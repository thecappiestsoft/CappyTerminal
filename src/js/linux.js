/* CappyTerminal – komendy trybu Linux. Komunikaty jak w GNU coreutils 8.32 z LANG=C.UTF-8. */
(function (CT) {
  'use strict';
  const F = CT.FS, E = CT.OPIS;
  const def = (n, x, fn) => { if (!fn) { fn = x; x = {}; } CT.def('linux', n, x, fn); };
  const sprobuj = (c, t) => { c.err(t); if (c.name === 'grep') c.err('Usage: grep [OPTION]... PATTERNS [FILE]...'); if (c.name === 'nano') return c.err("Type 'nano -h' for a list of available options."); return c.err("Try '" + c.name + " --help' for more information."); };
  // Zwraca {f: {flaga: true|wartość}, a: [argumenty]} albo {zle: kod}.
  function opcje(c, proste, zWart, dlugie, kod) {
    const f = {}, a = []; let stop = false; kod = kod || 1;
    for (let i = 0; i < c.args.length; i++) {
      const x = c.args[i];
      if (stop || x === '-' || x[0] !== '-') { a.push(x); continue; } if (x === '--') { stop = true; continue; }
      if (x.startsWith('--')) {
        const [n, w] = x.slice(2).split('='), k = (dlugie || {})[n];
        if (k && zWart && zWart.includes(k)) { f[k] = w !== undefined ? w : c.args[++i]; continue; } if (k) { f[k] = true; continue; }
        c.limit('flaga', x); sprobuj(c, c.name + ": unrecognized option '" + x + "'"); return { zle: kod };
      }
      for (let j = 1; j < x.length; j++) {
        const z = x[j];
        if (zWart && zWart.includes(z)) {
          const w = x.slice(j + 1) || c.args[++i]; if (w === undefined) { sprobuj(c, c.name + ": option requires an argument -- '" + z + "'"); return { zle: kod }; }
          f[z] = w; break;
        }
        if (!proste.includes(z)) { c.limit('flaga', '-' + z); sprobuj(c, c.name + ": invalid option -- '" + z + "'"); return { zle: kod }; }
        f[z] = true;
      }
    }
    return { f, a };
  }
  const ludzki = kb => { let v = kb * 1024, i = 0; const J = ['', 'K', 'M', 'G', 'T']; while (v >= 1024 && i < 4) { v /= 1024; i++; } if (!i) return String(v); const d = Math.ceil(v * 10 - 1e-9) / 10; return (d < 10 ? d.toFixed(1) : Math.ceil(v - 1e-9)) + J[i]; };
  const MIES = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), DNI = 'Sun Mon Tue Wed Thu Fri Sat'.split(' '), p2 = n => String(n).padStart(2, '0');
  const klasa = (c, x) => x.l !== undefined ? 'link' : x.d ? 'kat' : /\.(jpg|png|gif|bmp)$/i.test(x.n) ? 'obraz' : /\.(zip|gz|tar|tgz)$/i.test(x.n) ? 'arch' : '';
  const napisPraw = (x, t) => { const l = (x.d ? 'd' : x.l !== undefined ? 'l' : '-') + [6, 3, 0].map(p => { const b = t >> p & 7; return (b & 4 ? 'r' : '-') + (b & 2 ? 'w' : '-') + (b & 1 ? 'x' : '-'); }).join(''); return t & 0o1000 ? l.slice(0, 9) + (t & 1 ? 't' : 'T') : l; }; CT.napisPraw = napisPraw;
  const wolnoWpis = (c, seg) => F.wpis(c.m, seg), wolno = (c, r, b) => F.wolno(c.m, r.seg, r.node, b);

  def('pwd', { wbud: 1 }, function* (c) { const o = c.args.find(x => /^-./.test(x) && x !== '--'); if (o) { c.limit('flaga', o); c.err('bash: pwd: ' + o + ': invalid option'); c.err('pwd: usage: pwd [-LP]'); return 2; } c.ln(F.str(c.m, c.m.cwd)); return 0; });
  def('cd', { wbud: 1 }, function* (c) {
    const a = c.args.filter(x => x !== '--'); if (a.length > 1) return c.err('bash: cd: too many arguments');
    let p = a[0]; if (p === undefined) p = F.str(c.m, c.m.home); if (p === '') return 0; let pokaz = false;
    if (p === '-') { if (!c.m.prev) return c.err('bash: cd: OLDPWD not set'); p = F.str(c.m, c.m.prev); pokaz = true; }
    else if (/^-./.test(p)) { c.limit('flaga', p); c.err('bash: cd: ' + p.slice(0, 2) + ': invalid option'); c.err('cd: usage: cd [-L|[-P [-e]] [-@]] [dir]'); return 2; }
    const r = c.get(p); if (!r.node) return c.err('bash: cd: ' + p + ': ' + E[r.err]); if (!r.node.d) return c.err('bash: cd: ' + p + ': Not a directory'); if (!wolno(c, r, 1)) return c.err('bash: cd: ' + p + ': Permission denied');
    const lg = F.abs(c.m, p); c.m = { ...c.m, cwd: lg.join('/') === r.seg.join('/') ? r.seg : lg, prev: c.m.cwd }; if (pokaz) c.ln(p); return 0;
  });

  function cytuj(n) { return /^[\w@%+=:,.\/-]+$/.test(n) || /^[^\x00-\x7f\w]/.test(n) && !/[\s'"$*?&|;<>()\\!#~`[\]{}]/.test(n) ? n : n.includes("'") ? '"' + n + '"' : "'" + n + "'"; }
  function wypisz(c, l, f) { // l: [{n, x, seg}]
    const cyt = c.tty && l.some(e => cytuj(e.n) !== e.n), naz = e => { const q = c.tty ? cytuj(e.n) : e.n; return cyt && q === e.n ? ' ' + q : q; };
    if (f.l) {
      const R = l.map(e => [napisPraw(e.x, F.tryb(e.seg, e.x)), String(e.x.d ? 2 + e.x.k.filter(k => k.d).length : 1), ...F.wl(e.seg, e.x), f.h ? ludzki(F.size(c.m, e.x) / 1024) : String(F.size(c.m, e.x)), data(c, e.x.t)]);
      const s = [1, 2, 3, 4].map(i => Math.max(0, ...R.map(r => r[i].length)));
      l.forEach((e, i) => { const r = R[i]; c.out(r[0] + ' ' + r[1].padStart(s[0]) + ' ' + r[2].padEnd(s[1]) + ' ' + r[3].padEnd(s[2]) + ' ' + r[4].padStart(s[3]) + ' ' + r[5] + ' '); c.out(naz(e), klasa(c, e.x)); c.ln(e.x.l !== undefined ? ' -> ' + e.x.l : ''); }); return;
    }
    if (!c.tty) { for (const e of l) c.ln(e.n); return; } if (!l.length) return;
    const t = l.map(naz), dl = t.map(x => [...x].length); let kol = Math.min(l.length, Math.floor(c.env.cols / 3)) || 1, w, sz;
    for (; kol >= 1; kol--) {
      w = Math.ceil(l.length / kol); if (kol > 1 && Math.ceil(l.length / w) !== kol) continue; sz = []; for (let i = 0; i < l.length; i++) { const k = Math.floor(i / w); sz[k] = Math.max(sz[k] || 0, dl[i] + 2); }
      if (kol === 1 || sz.reduce((a, b) => a + b, 0) - 2 < c.env.cols) break;
    }
    for (let i = 0; i < w; i++) { for (let k = 0; i + k * w < l.length; k++) { const j = i + k * w; c.out(t[j], klasa(c, l[j].x)); if (j + w < l.length) c.out(' '.repeat(sz[k] - dl[j])); } c.out('\n'); }
  }
  function data(c, t) { const d = new Date(t), n = c.env.now(), st = n - t > 15778476e3 || t > n + 36e5; return MIES[d.getMonth()] + ' ' + String(d.getDate()).padStart(2) + ' ' + (st ? ' ' + d.getFullYear() : p2(d.getHours()) + ':' + p2(d.getMinutes())); }
  def('ls', function* (c) {
    const o = opcje(c, 'laRh1', '', { all: 'a', recursive: 'R', 'human-readable': 'h' }, 2); if (o.zle) return o.zle; const f = o.f, a = o.a.length ? o.a : ['.']; let kod = 0; const pl = [], ka = [];
    if (f['1'] && !f.l) f.jeden = 1;
    for (const p of a) { let r = f.l ? c.lget(p) : c.get(p); if (!r.node && r.err !== 'EACCES') r = c.lget(p); if (!r.node) { c.err("ls: cannot access '" + p + "': " + E[r.err]); kod = 2; } else (r.node.d ? ka : pl).push({ n: p, x: r.node, seg: r.seg }); }
    const tty = c.tty; const por = l => F.sort(c.m, l), W = l => { if (f.jeden && tty) for (const e of l) c.ln(cytuj(e.n), klasa(c, e.x)); else wypisz(c, l, f); };
    if (pl.length) W(por(pl)); let pierwszy = !pl.length; const nag = a.length > 1 || f.R;
    const kat = e => {
      if (!F.wolno(c.m, e.seg, e.x, 4)) { c.err("ls: cannot open directory '" + e.n + "': Permission denied"); kod = kod || 1; if (!f.R) kod = 2; return; }
      if (!pierwszy) c.ln(); pierwszy = false; if (nag) c.ln(e.n + ':');
      let l = por(e.x.k).map(x => ({ n: x.n, x, seg: e.seg.concat(x.n) })); if (!f.a) l = l.filter(y => y.n[0] !== '.');
      if (f.a) l.unshift({ n: '.', x: e.x, seg: e.seg }, { n: '..', x: F.walk(c.m, e.seg.slice(0, -1)).node, seg: e.seg.slice(0, -1) });
      if (f.l) { const s = l.reduce((q, y) => q + F.blocks(c.m, y.x), 0); c.ln('total ' + (f.h ? ludzki(s) : s)); } W(l);
      if (f.R) for (const y of l) if (y.x.d && y.n !== '.' && y.n !== '..') kat({ n: e.n.replace(/\/$/, '') + '/' + y.n, x: y.x, seg: y.seg });
    };
    for (const e of por(ka)) kat(e); return kod;
  });
  def('tree', function* (c) {
    const zl = c.args.find(x => x[0] === '-'); if (zl) { c.limit('flaga', zl); c.err("tree: Invalid argument -`" + (zl[1] || '') + "'."); c.err('usage: tree [directory ...]'); return 1; }
    let k = 0, p = 0; for (const s of c.args.length ? c.args : ['.']) {
      const r = c.get(s); if (!r.node || !r.node.d) { c.ln(s + (r.node ? '' : '  [error opening dir]')); continue; } c.ln(s, 'kat');
      const idz = (x, w, seg) => { if (!F.wolno(c.m, seg, x, 5)) return; const l = F.sort(c.m, x.k).filter(y => y.n[0] !== '.'); l.forEach((y, i) => { const o = i === l.length - 1; c.out(w + (o ? '└── ' : '├── ')); c.out(y.n, klasa(c, y)); c.ln(y.l !== undefined ? ' -> ' + y.l : ''); if (y.l !== undefined && (F.walk(c.m, seg.concat(y.n)).node || {}).d) k++; else if (y.d) { k++; idz(y, w + (o ? '    ' : '│\u00a0\u00a0 '), seg.concat(y.n)); } else p++; }); }; idz(r.node, '', r.seg);
    }
    c.ln('\n' + k + (k === 1 ? ' directory, ' : ' directories, ') + p + (p === 1 ? ' file' : ' files')); return 0;
  });
  def('clear', function* (c) { c.env.czysc(); return 0; });

  // ---- pliki i katalogi
  def('mkdir', function* (c) {
    const o = opcje(c, 'p', '', { parents: 'p' }); if (o.zle) return o.zle; if (!o.a.length) return sprobuj(c, 'mkdir: missing operand'); let k = 0; const t = c.env.now();
    for (const p of o.a) {
      const ab = F.abs(c.m, p), r = F.walk(c.m, ab), zle = (q, e) => { k = c.err('mkdir: cannot create directory ‘' + q + '’: ' + e); };
      if (!p) { zle('', E.ENOENT); continue; } if (r.node) { if (!o.f.p || !r.node.d) zle(p, 'File exists'); continue; }
      if (!F.przejscie(c.m, ab)) { zle(p, E.EACCES); continue; }
      if (!o.f.p) { if (r.err !== 'ENOENT') zle(p, E[r.err]); else if (!wolnoWpis(c, r.seg)) zle(p, E.EACCES); else c.put(r.seg, F.dir(r.seg[r.seg.length - 1], [], t)); continue; }
      for (let i = 1; i <= ab.length; i++) { const q = F.walk(c.m, ab.slice(0, i)); if (!q.node) { if (!wolnoWpis(c, q.seg)) { zle(p, E.EACCES); break; } c.put(q.seg, F.dir(ab[i - 1], [], t)); } else if (!q.node.d) { zle(p.split('/').slice(0, p.split('/').length - (ab.length - i)).join('/'), E.ENOTDIR); break; } }
    } return k;
  });
  def('touch', function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; if (!o.a.length) return sprobuj(c, 'touch: missing file operand'); let k = 0; const t = c.env.now();
    for (const p of o.a) { const r = c.get(p); if (r.node ? !wolno(c, r, 2) : r.err === 'ENOENT' && p && !p.endsWith('/') && !wolnoWpis(c, r.seg)) k = c.err("touch: cannot touch '" + p + "': Permission denied"); else if (r.node) c.put(r.seg, { ...r.node, t }); else if (r.err === 'ENOENT' && p && !p.endsWith('/')) c.put(r.seg, F.file(r.seg[r.seg.length - 1], '', t)); else k = c.err("touch: cannot touch '" + p + "': " + E[r.err]); } return k;
  });
  const baza = p => p.replace(/\/+$/, '').split('/').pop();
  const kopia = (x, n, t) => { const y = { ...x, n, t }; delete y.o; delete y.g; if (x.d) y.k = x.k.map(z => kopia(z, z.n, t)); return y; }; // kopia należy do tego, kto kopiuje
  const wewn = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);
  function przenies(c, mv) {
    const o = opcje(c, mv ? '' : 'r', '', mv ? {} : { recursive: 'r' }); if (o.zle) return o.zle; const a = o.a, N = c.name; if (!mv && c.args.includes('-R')) o.f.r = 1;
    if (!a.length) return sprobuj(c, N + ': missing file operand'); if (a.length === 1) return sprobuj(c, N + ": missing destination file operand after '" + a[0] + "'");
    const cel = a.pop(); let C = c.get(cel), k = 0; const wKat = C.node && C.node.d; if (a.length > 1 && !wKat) return c.err(N + ": target '" + cel + "' is not a directory");
    for (const p of a) {
      const r = mv ? c.lget(p) : c.get(p), nz = /(^|\/)\.{1,2}\/*$/.test(p) || !baza(p) ? r.seg && r.seg[r.seg.length - 1] : baza(p); if (!r.node) { k = c.err(N + ": cannot stat '" + p + "': " + E[r.err]); continue; }
      if (r.node.d && !mv && !o.f.r) { k = c.err("cp: -r not specified; omitting directory '" + p + "'"); continue; }
      const nap = wKat ? cel.replace(/\/$/, '') + '/' + (baza(p) || '.') : cel; const T = wKat ? F.walk(c.m, C.seg.concat(r.seg.length ? nz : []), mv) : mv ? c.lget(cel) : C, seg = T.seg;
      if (r.node.d && wewn(r.seg, seg) && !(mv && T.node === r.node && !wKat)) { k = c.err(mv ? "mv: cannot move '" + p + "' to a subdirectory of itself, '" + nap + "'" : "cp: cannot copy a directory, '" + p + "', into itself, '" + nap + "'"); continue; }
      if (T.node === r.node) { k = c.err(N + ": '" + p + "' and '" + nap + "' are the same file"); continue; }
      if (!T.node && (T.err !== 'ENOENT' || cel.endsWith('/') && !r.node.d)) { k = c.err(mv ? "mv: cannot move '" + p + "' to '" + nap + "': " + E[T.err] : 'cp: cannot create ' + (r.node.d ? 'directory' : 'regular file') + " '" + nap + "': " + (cel.endsWith('/') ? E.ENOTDIR : E[T.err])); continue; }
      if (T.node && r.node.d && !T.node.d) { k = c.err(N + ": cannot overwrite non-directory '" + nap + "' with directory '" + p + "'"); continue; }
      if (T.node && !r.node.d && T.node.d) { k = c.err(N + ": cannot overwrite directory '" + nap + "' with non-directory" + (mv ? '' : " '" + p + "'")); continue; }
      if (mv && T.node && T.node.d && T.node.k.length) { k = c.err("mv: cannot move '" + p + "' to '" + nap + "': Directory not empty"); continue; }
      const n = T.node ? T.node.n : seg[seg.length - 1], t = c.env.now();
      if (mv ? !wolnoWpis(c, r.seg) || !wolnoWpis(c, seg) : !(T.node && !T.node.d ? wolno(c, T, 2) : T.node || wolnoWpis(c, seg))) { k = c.err(mv ? "mv: cannot move '" + p + "' to '" + nap + "': Permission denied" : 'cp: cannot create ' + (r.node.d ? 'directory' : 'regular file') + " '" + nap + "': Permission denied"); continue; }
      if (!mv && !wolno(c, r, r.node.d ? 5 : 4)) { k = c.err(r.node.d ? "cp: cannot access '" + p + "': Permission denied" : "cp: cannot open '" + p + "' for reading: Permission denied"); continue; }
      if (mv) { const [wo, wg] = F.wl(r.seg, r.node); c.put(r.seg, null); const zn = { ...r.node, n }, [no, ng] = F.wl(seg, { ...zn, o: undefined, g: undefined }); delete zn.o; delete zn.g; if (wo !== no) zn.o = wo; if (wg !== ng) zn.g = wg; c.put(seg, zn); if (wewn(r.seg, c.m.cwd)) c.m = { ...c.m, cwd: seg.concat(c.m.cwd.slice(r.seg.length)) }; }
      else {
        const nowy = kopia(r.node, n, t); if (F.free(c.m) + (T.node ? F.du(c.m, T.node) : 0) < F.du(c.m, nowy)) { c.put(seg, { ...nowy, c: '', v: 0, k: [] }); k = c.err("cp: error writing '" + nap + "': No space left on device"); continue; }
        const scal = (x, y) => x && x.d && y.d ? { ...x, k: x.k.filter(z => !y.k.some(q => q.n === z.n)).concat(y.k.map(q => scal(x.k.find(z => z.n === q.n), q))) } : y; c.put(seg, scal(T.node, nowy));
      }
      if (wKat) C = c.get(cel);
    } return k;
  }
  def('cp', function* (c) { return przenies(c, false); }); def('mv', function* (c) { return przenies(c, true); });
  def('rm', { niszczy: 1 }, function* (c) {
    const o = opcje(c, 'rRf', '', { recursive: 'r', force: 'f' }); if (o.zle) return o.zle; const rek = o.f.r || o.f.R; if (!o.a.length) return o.f.f ? 0 : sprobuj(c, 'rm: missing operand'); let k = 0;
    for (const p of o.a) {
      if (/(^|\/)\.\.?\/*$/.test(p) && rek) { k = c.err("rm: refusing to remove '.' or '..' directory: skipping '" + p + "'"); continue; }
      const r = c.lget(p); if (!r.node) { if (!(o.f.f && r.err !== 'ENOTDIR') ) k = c.err("rm: cannot remove '" + p + "': " + E[r.err]); continue; }
      if (r.node.d && !rek) { k = c.err("rm: cannot remove '" + p + "': Is a directory"); continue; }
      if (!r.seg.length) c.sh.ev('korzen', {}); if (F.win(c.m) || c.m.user === 'root') { c.put(r.seg, null); continue; }
      const idz = (x, seg, s) => { if (x.d) { if (!F.wolno(c.m, seg, x, 5) && x.k.length) { k = c.err("rm: cannot remove '" + s + "': Permission denied"); return false; } let ok = true; for (const y of F.sort(c.m, x.k)) if (!idz(y, seg.concat(y.n), s.replace(/\/$/, '') + '/' + y.n)) ok = false; if (!ok) return false; } if (!seg.length) return false; if (!wolnoWpis(c, seg)) { k = c.err("rm: cannot remove '" + s + "': Permission denied"); return false; } c.put(seg, null); return true; }; idz(r.node, r.seg, p);
    } return k;
  });
  def('rmdir', { niszczy: 1 }, function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; if (!o.a.length) return sprobuj(c, 'rmdir: missing operand'); let k = 0;
    for (const p of o.a) { const r = c.lget(p), z = !r.node ? E[r.err] : !r.node.d ? E.ENOTDIR : r.node.k.length ? 'Directory not empty' : !wolnoWpis(c, r.seg) ? 'Permission denied' : ''; if (z) k = c.err("rmdir: failed to remove '" + p + "': " + z); else c.put(r.seg, null); } return k;
  });

  // ---- czytanie. dla(): treść każdego pliku albo wejścia, z komunikatem jak w danej komendzie
  const nieczyt = { cat: (p, e) => 'cat: ' + p + ': ' + E[e], wc: (p, e) => 'wc: ' + p + ': ' + E[e], cut: (p, e) => 'cut: ' + p + ': ' + E[e], uniq: (p, e) => e === 'EISDIR' ? "uniq: error reading '" + p + "'" : 'uniq: ' + p + ': ' + E[e], sort: (p, e) => e === 'EISDIR' ? 'sort: read failed: ' + p + ': Is a directory' : 'sort: cannot read: ' + p + ': ' + E[e] };
  nieczyt.head = nieczyt.tail = (p, e, n) => e === 'EISDIR' ? n + ": error reading '" + p + "': Is a directory" : n + ": cannot open '" + p + "' for reading: " + E[e];
  function* tresc(c, p) { if (p === '-') return { c: yield* c.wejscie() }; const r = c.read(p); if (r.err) { c.err(nieczyt[c.name](p, r.err, c.name)); return null; } return r; }
  def('cat', function* (c) { const o = opcje(c, ''); if (o.zle) return o.zle; let k = 0; for (const p of o.a.length ? o.a : ['-']) { const r = yield* tresc(c, p); if (r) c.out(r.c); else k = 1; } return k; });
  def('less', function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; let t = '', n = o.a[0]; if (!n) { if (c.stdin === null) return c.err('Missing filename ("less --help" for help)'); t = c.stdin; n = ''; }
    else for (const p of o.a) { const r = c.read(p); if (r.err) { c.err(r.err === 'EISDIR' ? p + ' is a directory' : p + ': ' + E[r.err]); return 1; } t += r.c; }
    if (c.tty) yield { k: 'pager', t, n }; else c.out(t); return 0;
  });
  function czolo(tail) {
    return function* (c) {
      const skrot = c.args.findIndex(x => /^-\d+$/.test(x)); if (skrot >= 0) c.args = c.args.slice(0, skrot).concat('-n', c.args[skrot].slice(1), c.args.slice(skrot + 1));
      const o = opcje(c, '', 'n', { lines: 'n' }); if (o.zle) return o.zle; const n = o.f.n === undefined ? '10' : o.f.n; if (!/^[+-]?\d+$/.test(n)) return c.err(c.name + ': invalid number of lines: ‘' + n + '’');
      let k = 0, dal = 0; const a = o.a.length ? o.a : ['-'];
      for (const p of a) {
        const r = yield* tresc(c, p); if (!r) { k = 1; continue; } if (a.length > 1) c.ln((dal ? '\n' : '') + '==> ' + (p === '-' ? 'standard input' : p) + ' <=='); dal = 1;
        const l = r.c.match(/[^\n]*\n|[^\n]+$/g) || [], x = Math.abs(+n); c.out((tail ? n[0] === '+' ? l.slice(Math.max(0, x - 1)) : x ? l.slice(-x) : [] : n[0] === '-' ? l.slice(0, Math.max(0, l.length - x)) : l.slice(0, x)).join(''));
      } return k;
    };
  }
  def('head', czolo(false)); def('tail', czolo(true));
  def('nano', function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; const p = o.a[0] || ''; let t = '';
    if (p) { const r = c.read(p); if (r.err === 'EISDIR') return c.err('"' + p + '" is a directory'); if (r.err && r.err !== 'ENOENT') return c.err('Directory "' + p.split('/').slice(0, -1).join('/') + '" does not exist'); t = r.c || ''; }
    yield { k: 'edit', app: 'nano', n: p, t, zapisz: (naz, tx) => { const b = c.write(naz, tx); if (!b) c.sh.ev('edycja', { p: naz }); return b ? E[b] : null; } }; return 0;
  });
  def('echo', { wbud: 1 }, function* (c) { const a = c.args.slice(); let n = false, e = false; while (a.length && /^-[neE]+$/.test(a[0])) { const x = a.shift(); if (x.includes('n')) n = true; if (x.includes('e')) e = true; } if (e) a.forEach((x, i) => { a[i] = x.replace(/\\([nt\\])/g, (q, z) => ({ n: '\n', t: '\t', '\\': '\\' })[z]); }); c.out(a.join(' ') + (n ? '' : '\n')); return 0; });

  // ---- wyszukiwanie
  def('find', function* (c) {
    const a = c.args.slice(), pk = []; while (a.length && !/^[-(!]/.test(a[0])) pk.push(a.shift()); const war = [];
    while (a.length) {
      const x = a.shift(); if (x !== '-name') { if (x[0] !== '-') { c.err("find: paths must precede expression: `" + x + "'"); if (c.args.includes('-name')) c.err("find: possible unquoted pattern after predicate `-name'?"); return 1; } c.limit('flaga', x); return c.err("find: unknown predicate `" + x + "'"); }
      if (!a.length) return c.err("find: missing argument to `-name'"); war.push(F.glob(a.shift()));
    }
    let k = 0; for (const p of pk.length ? pk : ['.']) {
      const r = c.lget(p); if (!r.node) { k = c.err('find: ‘' + p + '’: ' + E[r.err]); continue; }
      const idz = (x, s, n, seg) => { if (war.every(w => w.test(n))) c.ln(s); if (x.d) { if (!F.wolno(c.m, seg, x, 5)) { k = c.err('find: ‘' + s + '’: Permission denied'); return; } for (const y of F.sort(c.m, x.k)) idz(y, s.replace(/\/$/, '') + '/' + y.n, y.n, seg.concat(y.n)); } }; idz(r.node, p, p === '.' ? '.' : baza(p) || '/', r.seg);
    } return k;
  });
  CT.wzor = (w, i) => { // BRE → RegExp
    let r = ''; for (let j = 0; j < w.length; j++) { const z = w[j];
      if (z === '\\' && j + 1 < w.length) { const n = w[++j]; r += '+?|(){}'.includes(n) || /[wWsSbB1-9<>]/.test(n) ? (n === '<' || n === '>' ? '\\b' : '+?|(){}'.includes(n) ? n : '\\' + n) : n.replace(/[^\w]/, '\\$&'); }
      else if ('+?|(){}'.includes(z)) r += '\\' + z; else if (z === '[') { let e = w.indexOf(']', j + (w[j + 1] === '^' ? 3 : 2)); if (e < 0) throw 0; r += '[' + w.slice(j + 1, e).replace(/[\\[]/g, '\\$&') + ']'; j = e; } else if (z === '*' && (!r || r === '^')) r += '\\*'; else r += z; }
    return new RegExp(r, i ? 'gi' : 'g');
  };
  def('grep', function* (c) {
    const o = opcje(c, 'irnRvcql', '', { 'ignore-case': 'i', recursive: 'r', 'line-number': 'n', 'invert-match': 'v', count: 'c', quiet: 'q' }, 2); if (o.zle) return 2; const rek = o.f.r || o.f.R;
    if (!o.a.length) { c.err('Usage: grep [OPTION]... PATTERNS [FILE]...'); c.err("Try 'grep --help' for more information."); return 2; }
    let re; try { re = CT.wzor(o.a[0], o.f.i); } catch (e) { c.err('grep: Unmatched [, [^, [:, [., or [='); return 2; }
    const pl = o.a.slice(1), naz = pl.length > 1 || rek; let traf = 0, zle = 0;
    const szukaj = (t, n) => { let ile = 0; CT.linie(t).forEach((l, i) => {
      re.lastIndex = 0; if (re.test(l) === !!o.f.v) return; traf++; ile++; if (o.f.c || o.f.q || o.f.l) return; if (naz) { c.out(n, 'plik'); c.out(':', 'sep'); } if (o.f.n) { c.out(String(i + 1), 'nr'); c.out(':', 'sep'); }
      if (!c.tty || o.f.v) { c.ln(l); return; } let p = 0, m; re.lastIndex = 0; while ((m = re.exec(l))) { if (!m[0]) { re.lastIndex++; continue; } c.out(l.slice(p, m.index)); c.out(m[0], 'traf'); p = m.index + m[0].length; } c.ln(l.slice(p));
    }); if (o.f.q) return; if (o.f.l) { if (ile) c.ln(n, 'plik'); } else if (o.f.c) c.ln((naz ? n + ':' : '') + ile); };
    if (!pl.length && !rek) szukaj(yield* c.wejscie(), '(standard input)');
    for (const p of pl.length ? pl : rek ? [''] : []) {
      if (p === '-') { szukaj(yield* c.wejscie(), '(standard input)'); continue; } const r = c.get(p || '.'); if (!r.node && !CT.jestNul(c.m, p)) { c.err('grep: ' + p + ': ' + E[r.err]); zle = 1; continue; } if (!r.node) continue;
      if (r.node.d && !rek) { c.err('grep: ' + p + ': Is a directory'); zle = 1; continue; }
      const idz = (x, s, seg) => { if (!F.wolno(c.m, seg, x, x.d ? 5 : 4)) { c.err('grep: ' + s + ': Permission denied'); zle = 1; } else if (x.l !== undefined) { /* grep -r nie idzie za dowiązaniami */ } else if (!x.d) szukaj(x.c, s); else for (const y of F.sort(c.m, x.k)) idz(y, (s ? s.replace(/\/$/, '') + '/' : '') + y.n, seg.concat(y.n)); }; idz(r.node, p, r.seg);
    } return zle ? 2 : traf ? 0 : 1;
  });

  // ---- przetwarzanie
  def('wc', function* (c) {
    const o = opcje(c, 'lwc', '', { lines: 'l', words: 'w', bytes: 'c' }); if (o.zle) return o.zle; const f = o.f.l || o.f.w || o.f.c ? o.f : { l: 1, w: 1, c: 1 }, w = [], a = o.a.length ? o.a : ['-']; let k = 0, bezr = !o.a.length || a.includes('-');
    for (const p of a) {
      const r = p !== '-' ? c.read(p) : { c: yield* c.wejscie() }; if (r.err) { k = c.err('wc: ' + p + ': ' + E[r.err]); if (r.err === 'EISDIR') { w.push([0, 0, 0, p]); bezr = true; } continue; }
      w.push([(r.c.match(/\n/g) || []).length, (r.c.match(/\S+/g) || []).length, r.node ? F.size(c.m, r.node) : F.bytes(c.m, r.c), o.a.length ? p : '']);
    }
    if (a.length > 1) w.push([0, 1, 2].map(i => w.reduce((s, x) => s + x[i], 0)).concat('total')); const kol = ['l', 'w', 'c'].map((z, i) => f[z] ? i : -1).filter(i => i >= 0);
    const sz = kol.length === 1 && a.length === 1 ? 1 : bezr && !c.zPliku ? 7 : String(Math.max(...w.map(x => x[2]), 0)).length; for (const x of w) c.ln(kol.map(i => String(x[i]).padStart(sz)).join(' ') + (x[3] ? ' ' + x[3] : '')); return k;
  });
  const pkt = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  def('sort', function* (c) {
    const o = opcje(c, 'rnuh', '', { reverse: 'r', 'numeric-sort': 'n', unique: 'u', 'human-numeric-sort': 'h' }, 2); if (o.zle) return 2; let l = [];
    for (const p of o.a.length ? o.a : ['-']) { const r = yield* tresc(c, p); if (!r) return 2; l = l.concat(CT.linie(r.c)); }
    const licz = s => { const m = /^\s*(-?\d*\.?\d*)([KMGT]?)/.exec(s), j = o.f.h ? ' KMGT'.indexOf(m[2] || ' ') : 0; return (parseFloat(m[1]) || 0) * 1024 ** j; }, n = o.f.n || o.f.h;
    const klucz = n ? (a, b) => licz(a) - licz(b) : pkt; l = l.map((x, i) => [x, i]).sort((a, b) => (klucz(a[0], b[0]) || (o.f.u ? 0 : pkt(a[0], b[0]))) * (o.f.r ? -1 : 1) || a[1] - b[1]).map(x => x[0]); if (o.f.u) l = l.filter((x, i) => !i || klucz(x, l[i - 1])); for (const x of l) c.ln(x); return 0;
  });
  def('uniq', function* (c) {
    const o = opcje(c, 'c', '', { count: 'c' }); if (o.zle) return o.zle; const r = yield* tresc(c, o.a[0] || '-'); if (!r) return 1; let p = null, n = 0, w = '';
    const daj = () => { if (p !== null) w += (o.f.c ? String(n).padStart(7) + ' ' : '') + p + '\n'; }; for (const l of CT.linie(r.c)) { if (l === p) n++; else { daj(); p = l; n = 1; } } daj();
    if (o.a[1]) { const b = c.write(o.a[1], w); if (b) return c.err('uniq: ' + o.a[1] + ': ' + E[b]); } else c.out(w); return 0;
  });
  def('cut', function* (c) {
    const o = opcje(c, '', 'dfc', { delimiter: 'd', fields: 'f', characters: 'c' }); if (o.zle) return o.zle; const pola = o.f.f, l = pola !== undefined ? pola : o.f.c;
    if (o.f.d !== undefined && [...o.f.d].length !== 1) return sprobuj(c, 'cut: the delimiter must be a single character'); if (l === undefined) return sprobuj(c, 'cut: you must specify a list of bytes, characters, or fields');
    const z = []; for (const x of l.split(',')) { const m = /^(\d*)(-?)(\d*)$/.exec(x); if (!m || !x || x === '-') return sprobuj(c, 'cut: invalid ' + (pola !== undefined ? 'field value' : 'byte or character position') + ' ‘' + x + '’'); if (m[1] === '0') return sprobuj(c, pola !== undefined ? 'cut: fields are numbered from 1' : 'cut: byte/character positions are numbered from 1'); z.push([+m[1] || 1, m[2] ? +m[3] || Infinity : +m[1]]); }
    const jest = i => z.some(([a, b]) => i + 1 >= a && i + 1 <= b), d = o.f.d || '\t'; let k = 0;
    for (const p of o.a.length ? o.a : ['-']) { const r = yield* tresc(c, p); if (!r) { k = 1; continue; } for (const w of CT.linie(r.c)) c.ln(pola !== undefined ? w.includes(d) ? w.split(d).filter((x, i) => jest(i)).join(d) : w : [...w].filter((x, i) => jest(i)).join('')); } return k;
  });

  // ---- system
  const dodatkowy = (c, a, n) => a.length > n ? sprobuj(c, c.name + ': extra operand ‘' + a[n] + '’') : 0;
  def('whoami', function* (c) { const o = opcje(c, ''); if (o.zle) return o.zle; if (dodatkowy(c, o.a, 0)) return 1; c.ln(c.m.user); return 0; });
  def('hostname', function* (c) { const o = opcje(c, ''); if (o.zle) return o.zle; if (o.a.length) { if (c.m.user !== 'root') return c.err('hostname: you must be root to change the host name'); c.m = { ...c.m, host: o.a[0] }; return 0; } c.ln(c.m.host); return 0; });
  def('date', function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; if (o.a[0] && o.a[0][0] === '+') { c.limit('flaga', o.a[0]); return c.sym('Własnych formatów daty (' + o.a[0] + ') symulator jeszcze nie zna.', 'The simulator does not know custom date formats (' + o.a[0] + ') yet.'); } if (o.a.length) return c.err('date: invalid date ‘' + o.a[0] + '’');
    const d = new Date(c.env.now()); let s = 'CET'; try { s = new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(d).find(x => x.type === 'timeZoneName').value; } catch (e) { /* zostaje CET */ }
    c.ln(DNI[d.getDay()] + ' ' + MIES[d.getMonth()] + ' ' + String(d.getDate()).padStart(2) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ' ' + s + ' ' + d.getFullYear()); return 0;
  });
  def('history', { wbud: 1 }, function* (c) { if (c.args.length) { const x = c.args[0]; if (/^\d+$/.test(x)) { const h = c.env.hist; h.slice(-x).forEach((l, i) => c.ln(String(h.length - Math.min(+x, h.length) + i + 1).padStart(5) + '  ' + l)); return 0; } if (x[0] === '-') { c.limit('flaga', x); c.err('bash: history: ' + x + ': invalid option'); c.err('history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]'); return 2; } return c.err('bash: history: ' + x + ': numeric argument required'); } c.env.hist.forEach((l, i) => c.ln(String(i + 1).padStart(5) + '  ' + l)); return 0; });
  def('df', function* (c) {
    const o = opcje(c, 'h', '', { 'human-readable': 'h' }); if (o.zle) return o.zle; for (const p of o.a) if (!c.get(p).node) return c.err('df: ' + p + ': ' + E[c.get(p).err]);
    const d = c.m.disk, wolne = F.free(c.m), uz = d.size - wolne, H = x => o.f.h ? ludzki(x) : String(x), w = [['Filesystem', o.f.h ? 'Size' : '1K-blocks', 'Used', o.f.h ? 'Avail' : 'Available', 'Use%', 'Mounted on'], ['/dev/sda1', H(d.size), H(uz), H(wolne), Math.ceil(uz * 100 / d.size) + '%', '/']];
    const sz = [14, 5, 5, 5, 4].map((m, i) => Math.max(m, w[0][i].length, w[1][i].length)); for (const r of w) c.ln(r[0].padEnd(sz[0]) + ' ' + [1, 2, 3, 4].map(i => r[i].padStart(sz[i])).join(' ') + ' ' + r[5]); return 0;
  });
  def('du', function* (c) {
    const o = opcje(c, 'hsa', '', { 'human-readable': 'h', summarize: 's', all: 'a' }); if (o.zle) return o.zle; if (o.f.s && o.f.a) return sprobuj(c, 'du: cannot both summarize and show all entries'); let k = 0; const daj = (x, s) => c.ln((o.f.h ? ludzki(F.du(c.m, x)) : F.du(c.m, x)) + '\t' + s);
    for (const p of o.a.length ? o.a : ['.']) { const r = c.get(p); if (!r.node) { k = c.err("du: cannot access '" + p + "': " + E[r.err]); continue; } const idz = (x, s, top, seg) => { if (x.d) { if (!F.wolno(c.m, seg, x, 5)) k = c.err("du: cannot read directory '" + s + "': Permission denied"); else for (const y of F.sort(c.m, x.k)) idz(y, s.replace(/\/$/, '') + '/' + y.n, false, seg.concat(y.n)); } if (top || !o.f.s && (x.d || o.f.a)) daj(x, s); }; idz(r.node, p, true, r.seg); } return k;
  });

  // ---- sieć (udawana)
  CT.host = (m, n) => { const x = n.toLowerCase(); if (x === 'localhost' || x === '127.0.0.1') return { n: 'localhost', ip: '127.0.0.1', zyje: 1, ms: .04 }; const pl = F.walk(m, CT.sciezka(m.os, m.os === 'linux' ? '/etc/hosts' : '/Windows/System32/drivers/etc/hosts')).node; if (pl && !pl.d) for (const w of pl.c.split('\n')) { const [ip, ...nn] = w.replace(/#.*/, '').trim().split(/\s+/); if (nn.some(q => q.toLowerCase() === x) && /^\d+(\.\d+){3}$/.test(ip)) return ip === '127.0.0.1' ? { n: x, ip, zyje: 1, ms: .04 } : { ...(m.net.hosts.find(h => h.ip === ip) || { ip, zyje: 0 }), n: x }; }
    return m.net.hosts.find(h => h.ip === x || h.n === x || h.n + '.lan' === x) || (/^\d+\.\d+\.\d+\.\d+$/.test(x) && x.split('.').every(q => +q < 256) ? { n: x, ip: x, zyje: 0 } : null); };
  def('ping', function* (c) {
    const o = opcje(c, '', 'c', {}, 2); if (o.zle) return 2; if (!o.a.length) { c.err('ping: usage error: Destination address required'); return 2; } const ile = o.f.c === undefined ? Infinity : +o.f.c;
    if (!(ile >= 1)) return c.err("ping: invalid argument: '" + o.f.c + "'"); const n = o.a[o.a.length - 1], h = CT.host(c.m, n); if (!h) { c.err('ping: ' + n + ': Name or service not known'); return 2; }
    const kto = n === h.ip ? h.ip : h.n + ' (' + h.ip + ')', cz = []; c.ln('PING ' + n + ' (' + h.ip + ') 56(84) bytes of data.'); let i = 0, stop = false; c.sh.ev('ping', { n: h.n, ip: h.ip, zyje: h.zyje });
    while (i < ile && !stop) {
      i++; if (h.zyje) { const t = h.ms * (1 + ((i * 37) % 11) / 20); cz.push(t); c.ln('64 bytes from ' + kto + ': icmp_seq=' + i + ' ttl=64 time=' + (t < 1 ? t.toFixed(3) : t.toFixed(2)) + ' ms'); }
      if (i < ile || !h.zyje) stop = (yield { k: 'sleep', ms: 1000, bezKonca: ile === Infinity }) === 'stop';
    }
    if (stop) c.ln('^C'); c.ln('\n--- ' + n + ' ping statistics ---'); c.ln(i + ' packets transmitted, ' + cz.length + ' received, ' + (cz.length ? 0 : 100) + '% packet loss, time ' + ((i - 1) * 1000 + i * 9 % 40) + 'ms');
    if (cz.length) { const sr = cz.reduce((a, b) => a + b) / cz.length; c.ln('rtt min/avg/max/mdev = ' + [Math.min(...cz), sr, Math.max(...cz), Math.sqrt(cz.reduce((a, b) => a + (b - sr) ** 2, 0) / cz.length)].map(x => x.toFixed(3)).join('/') + ' ms'); } else c.ln(); return cz.length ? 0 : 1;
  });
  def('ip', function* (c) {
    const a = c.args; if (a[0] && a[0][0] === '-') { c.limit('flaga', a[0]); c.err('Option "' + a[0] + '" is unknown, try "ip -help".'); return 255; }
    if (!a[0] || !/^a(d(d(r(e(s(s)?)?)?)?)?)?$/.test(a[0])) { if (a[0]) { c.limit('flaga', a[0]); c.err('Object "' + a[0] + '" is unknown, try "ip help".'); } else c.err('Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }'); return a[0] ? 1 : 255; }
    if (a.length > 1 && a[1] !== 'show') { c.limit('flaga', a[1]); return c.err('Command "' + a[1] + '" is unknown, try "ip address help".'); } const n = c.m.net;
    c.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n       valid_lft forever preferred_lft forever\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n    link/ether ' + n.mac + ' brd ff:ff:ff:ff:ff:ff\n    inet ');
    c.out(n.ip, 'ip'); c.out('/24 brd ' + n.brd + ' scope global eth0\n       valid_lft forever preferred_lft forever\n'); return 0;
  });
  def('ifconfig', function* (c) {
    const a = c.args[0]; if (a && a[0] === '-') { c.limit('flaga', a); return c.err('ifconfig: option `' + a + "' not recognised."); } if (a && a !== 'eth0' && a !== 'lo') return c.err(a + ': error fetching interface information: Device not found'); const n = c.m.net;
    if (a !== 'lo') c.out('eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet ' + n.ip + '  netmask ' + n.mask + '  broadcast ' + n.brd + '\n        ether ' + n.mac + '  txqueuelen 1000  (Ethernet)\n        RX packets 18231  bytes 20411873 (20.4 MB)\n        RX errors 0  dropped 0  overruns 0  frame 0\n        TX packets 9120  bytes 1204331 (1.2 MB)\n        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0\n\n');
    if (a !== 'eth0') c.out('lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n        loop  txqueuelen 1000  (Local Loopback)\n        RX packets 412  bytes 38120 (38.1 KB)\n        RX errors 0  dropped 0  overruns 0  frame 0\n        TX packets 412  bytes 38120 (38.1 KB)\n        TX errors 0  dropped 0 overruns 0  carrier 0  collisions 0\n\n'); return 0;
  });

  // ---- pomoc
  def('man', function* (c) {
    const o = opcje(c, ''); if (o.zle) return o.zle; const n = o.a[0]; if (!n) return c.err("What manual page do you want?\nFor example, try 'man man'."); const t = CT.pomoc('linux', n, c.env.lang, 'man', c.tty ? c.env.cols - 4 : 0); if (!t) { c.err('No manual entry for ' + n); return 16; }
    if (c.tty) yield { k: 'pager', t, n: 'man ' + n }; else c.out(t); return 0;
  });
  def('help', { wbud: 1 }, function* (c) {
    if (c.args[0]) { const t = CT.pomoc('linux', c.args[0], c.env.lang, '', c.tty ? c.env.cols : 0); if (!t) return c.err("bash: help: no help topics match `" + c.args[0] + "'.  Try `help help' or `man -k " + c.args[0] + "' or `info " + c.args[0] + "'."); c.out(t); return 0; }
    lista(c, 'linux'); return 0;
  });
  function lista(c, os) { const O = CT.OPISY[os], cols = c.tty ? c.env.cols : 0; for (const n of Object.keys(O).sort()) { const p = (os !== 'linux' ? n.toUpperCase() : n).padEnd(15); c.out(p, 'nr'); c.ln(CT.zawin(p + O[n].d[c.env.lang === 'en' ? 1 : 0], cols, 15).slice(p.length)); } c.ln('\n' + CT.zawin(CT.L(c.env.lang, 'Więcej o komendzie: ', 'More about a command: ') + (os !== 'linux' ? 'dir /?' : 'man ls, ls --help'), cols, 0)); }
  CT.listaPomocy = lista; CT.linuxNarz = { opcje, sprobuj, ludzki, data, p2, MIES, DNI, tresc };
  CT.dodajHelp = () => { const R = CT.REJ.linux; for (const n in R) if (!['echo', '[', 'test'].includes(n) && !R[n].hlp) { R[n].hlp = 1; const f = R[n].fn; R[n].fn = function* (c) { if (c.args.includes('--help')) { c.out(CT.pomoc('linux', R[n].nazwa, c.env.lang, '', c.tty ? c.env.cols : 0)); return 0; } return yield* f(c); }; } };
})(globalThis.CT);
