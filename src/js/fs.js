/* CappyTerminal – wirtualny system plików. Węzły są niezmienne: zmiana kopiuje tylko ścieżkę do korzenia,
   więc migawka dla „Cofnij czas” to po prostu poprzedni obiekt maszyny.
   Węzeł: {n: nazwa, t: czas zmiany, d: 1, k: [dzieci]} albo {n, t, c: treść, v: doliczone bajty, h: ukryty}.
   Dowiązanie: {n, t, c: '', l: cel, lt: 'D' | 'J' (Windows)}. Archiwum: pole a (wpisy tar) albo s (jeden plik gzip), gz: 1. */
(function (CT) {
  'use strict';
  const wielkosci = new WeakMap();
  const F = CT.FS = {
    dir: (n, k, t) => ({ n, t: t || 0, d: 1, k: k || [] }),
    file: (n, c, t, x) => Object.assign({ n, t: t || 0, c: c || '' }, x || {}),
    now: () => Date.now(),
    win: m => m.os !== 'linux', // cmd i retro DOS: ukośnik wsteczny, dysk C:, bez wielkości liter
    same: (m, a, b) => F.win(m) ? a.toLowerCase() === b.toLowerCase() : a === b,
    child: (m, d, n) => d.k.find(x => F.same(m, x.n, n)) || null,
    // Linux liczy bajty UTF-8; cmd: jeden bajt na znak i CR przed każdym LF.
    bytes(m, s) {
      if (F.win(m)) { let n = s.length; for (let i = 0; i < s.length; i++) if (s[i] === '\n') n++; return n; }
      let n = 0; for (const z of s) { const c = z.codePointAt(0); n += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4; } return n;
    },
    size(m, x) { return x.d ? 4096 : x.l !== undefined ? F.win(m) ? 0 : x.l.length : F.bytes(m, x.c) + (x.v || 0); },
    blocks(m, x) { return x.d ? 4 : x.l !== undefined ? 0 : Math.ceil(F.size(m, x) / 4096) * 4; }, // w KiB, jak na dysku z blokiem 4 KiB
    du(m, x) {
      if (!x.d) return F.blocks(m, x);
      if (wielkosci.has(x)) return wielkosci.get(x);
      let s = 4; for (const k of x.k) s += F.du(m, k); wielkosci.set(x, s); return s;
    },
    free: m => Math.max(0, m.disk.size - m.disk.base - F.du(m, m.root)),
    sort(m, l) {
      const f = F.win(m) ? x => x.n.toUpperCase() : x => x.n;
      return l.slice().sort((a, b) => { const p = f(a), q = f(b); return p < q ? -1 : p > q ? 1 : 0; });
    },
    // Tekst ścieżki → tablica nazw od korzenia; null = nie ma takiego dysku.
    abs(m, s, cwd) {
      let b = cwd || m.cwd, p = s;
      if (F.win(m)) {
        p = p.replace(/\//g, '\\'); const d = /^([a-z]):/i.exec(p);
        if (d) { if (d[1].toUpperCase() !== 'C') return null; p = p.slice(2); }
        if (p[0] === '\\') b = [];
        p = p.split('\\');
      } else { if (p[0] === '/') b = []; p = p.split('/'); }
      const w = b.slice();
      for (const x of p) { if (!x || x === '.') continue; if (x === '..') w.pop(); else w.push(m.os === 'dos' && !/[*?]/.test(x) ? F.n83(x) : x); }
      return w;
    },
    // DOS zna tylko nazwy 8.3: osiem znaków, kropka, trzy znaki, wszystko wielkimi literami
    n83(x) { const i = x.lastIndexOf('.'), cz = y => y.replace(/[ .+,;=[\]]/g, '').toUpperCase(); return i > 0 ? cz(x.slice(0, i)).slice(0, 8) + (i < x.length - 1 ? '.' + cz(x.slice(i + 1)).slice(0, 3) : '') : cz(x).slice(0, 8); },
    // Prawa w Linuksie. Węzeł trzyma tylko to, co różni się od domyślnych: m (tryb), o (właściciel), g (grupa).
    wl(seg, x) { const d = seg[0] === 'srv' && seg.length > 1 || (seg[0] === 'home' || seg[0] === 'tmp') && seg.length > 1 ? 'kapi' : 'root'; return [x.o || d, x.g || x.o || d]; },
    tryb: (seg, x) => x.l !== undefined ? 0o777 : x.m !== undefined ? x.m : x.d ? seg.length === 1 && seg[0] === 'tmp' ? 0o1777 : seg.length === 1 && seg[0] === 'root' ? 0o700 : 0o755 : seg[0] === 'usr' ? 0o755 : 0o644,
    wolno(m, seg, x, bit, kto) {
      if (F.win(m)) return true; const u = kto || m.user; if (u === 'root') return bit !== 1 || !!x.d || (F.tryb(seg, x) & 0o111) > 0;
      const [o, g] = F.wl(seg, x), t = F.tryb(seg, x), gr = m.uz && m.uz[u] ? m.uz[u].gr : [u]; return ((o === u ? t >> 6 : gr.includes(g) ? t >> 3 : t) & bit) === bit;
    },
    // Czy wolno dodać albo usunąć wpis w katalogu, w którym leży seg?
    wpis(m, seg) { const k = seg.slice(0, -1), d = F.walk(m, k).node; if (!d || !F.wolno(m, k, d, 3)) return !d; if (F.tryb(k, d) & 0o1000 && m.user !== 'root') { const x = F.walk(m, seg, true).node; if (x && F.wl(seg, x)[0] !== m.user) return false; } return true; },
    przejscie(m, seg) { if (F.win(m) || m.user === 'root') return true; let x = m.root, s = []; for (let i = 0; i < seg.length; i++) { if (!x || !x.d) return true; if (!F.wolno(m, s, x, 1)) return false; x = F.child(m, x, seg[i]); s = s.concat(seg[i]); if (x && x.l !== undefined && i < seg.length - 1) { const r = F.walk(m, s); if (!r.node) return true; if (!F.przejscie(m, r.seg)) return false; x = r.node; s = r.seg; } } return true; },
    // {seg, node, err}: err = ENOENT (nie ma), ENOPATH (nie ma katalogu po drodze), ENOTDIR, ELOOP. Idzie za dowiązaniami, więc seg to prawdziwe miejsce; sam = true zatrzymuje się na ostatnim dowiązaniu.
    walk(m, seg, sam, gl) {
      let x = m.root, real = [];
      for (let i = 0; i < seg.length; i++) {
        if (!x.d) return { seg, node: null, err: 'ENOTDIR' };
        const y = F.child(m, x, seg[i]);
        if (!y) return { seg: real.concat(seg.slice(i)), node: null, err: i === seg.length - 1 ? 'ENOENT' : 'ENOPATH' };
        if (y.l !== undefined && !(sam && i === seg.length - 1)) {
          const ost = i === seg.length - 1, cel = (gl || 0) > 12 ? null : F.abs(m, y.l, real), r = cel ? F.walk(m, cel, false, (gl || 0) + 1) : { seg, node: null, err: 'ELOOP' };
          if (r.node && r.node.d && F.win(m) && !y.lt) return { seg, node: null, err: 'ENOTDIR' }; // mklink bez /d nie prowadzi do katalogu
          if (!r.node) return { seg: r.seg.concat(seg.slice(i + 1)), node: null, err: ost || r.err === 'ELOOP' ? r.err : 'ENOPATH' }; real = r.seg.slice(); x = r.node; continue;
        }
        real.push(y.n); x = y;
      }
      return { seg: real, node: x, err: null };
    },
    lget: (m, s, cwd) => F.get(m, s, cwd, !/(^|[\/\\])\.{0,2}$/.test(s)), // samo dowiązanie, a nie to, na co wskazuje
    get(m, s, cwd, sam) {
      const a = F.abs(m, s, cwd); if (!a) return { seg: null, node: null, err: 'EDRIVE' };
      if (!F.przejscie(m, a)) return { seg: a, node: null, err: 'EACCES' };
      const r = F.walk(m, a, sam); if (r.seg !== a && r.node && r.seg.length && !F.przejscie(m, r.seg)) return { seg: r.seg, node: null, err: 'EACCES' };
      if (r.node && !r.node.d && /[\/\\]$/.test(s) && (F.win(m) || s.endsWith('/'))) return { seg: r.seg, node: null, err: 'ENOTDIR' };
      return r;
    },
    str(m, seg) { return F.win(m) ? 'C:\\' + seg.join('\\') : '/' + seg.join('/'); },
    // Zamienia węzeł pod ścieżką (null = usuwa) i zwraca nową maszynę.
    put(m, seg, node, now) {
      if (seg.length > 1) { let x = m.root; for (let i = 0; x && x.d && i < seg.length - 1; i++) x = F.child(m, x, seg[i]); if (x && x.l !== undefined) { const r = F.walk(m, seg.slice(0, -1)); if (r.node) seg = r.seg.concat(seg[seg.length - 1]); } }
      const t = now || F.now(); if (node && m.user === 'root' && !node.o && m.os === 'linux' && F.wl(seg, node)[0] !== 'root' && !F.walk(m, seg, true).node) node = { ...node, o: 'root', g: 'root' };
      const idz = (x, i) => {
        const j = x.k.findIndex(y => F.same(m, y.n, seg[i])), k = x.k.slice();
        if (i === seg.length - 1) {
          const nowy = j < 0;
          if (node) { if (nowy) k.push(node); else k[j] = node; } else if (!nowy) k.splice(j, 1);
          return Object.assign({}, x, { k, t: node && !nowy ? x.t : t });
        }
        k[j] = idz(k[j], i + 1); return Object.assign({}, x, { k });
      };
      if (!seg.length) return Object.assign({}, m, { root: node || Object.assign({}, m.root, { k: [] }) });
      return Object.assign({}, m, { root: idz(m.root, 0) });
    },
    each(m, x, seg, f) { f(x, seg); if (x.d) for (const k of F.sort(m, x.k)) F.each(m, k, seg.concat(k.n), f); },
    files(m, x, seg) { const l = []; F.each(m, x, seg || [], (y, s) => { if (!y.d) l.push(F.str(m, s)); }); return l; },
    glob(w, win) { // wzorzec z * ? [ ] → RegExp
      let r = '';
      for (let i = 0; i < w.length; i++) {
        const z = w[i];
        if (z === '*') r += '[^]*'; else if (z === '?') r += '[^]';
        else if (z === '[' && !win && w.indexOf(']', i + 2) > 0) { const j = w.indexOf(']', i + 2); r += '[' + w.slice(i + 1, j).replace(/^!/, '^').replace(/[\\\]]/g, '\\$&') + ']'; i = j; }
        else { if (z === '\\' && !win && i + 1 < w.length) i++; r += w[i].replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); }
      }
      try { return new RegExp('^' + r + '$', win ? 'i' : ''); } catch (e) { return /^(?!)/; }
    },
  };
})(globalThis.CT = globalThis.CT || {});
