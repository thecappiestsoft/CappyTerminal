/* CappyTerminal – komendy trybu Windows. Wzór: cmd z angielskimi komunikatami i polskim formatem daty. */
(function (CT) {
  'use strict';
  const F = CT.FS, W = CT.W, p2 = n => String(n).padStart(2, '0'); const def = (n, x, fn) => { if (!fn) { fn = x; x = {}; } CT.def('windows', n, x, fn); }, wb = { wbud: 1 };
  const licz = n => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
  const kal = t => { const d = new Date(t); return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear(); }, godz = t => { const d = new Date(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
  CT.dataWin = t => ['niedz.', 'pon.', 'wt.', 'śr.', 'czw.', 'pt.', 'sob.'][new Date(t).getDay()] + ' ' + kal(t); CT.czasWin = t => { const d = new Date(t); return String(d.getHours()).padStart(2) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds()) + ',' + p2(Math.floor(d.getMilliseconds() / 10)); };
  const skl = c => c.err(W.syntax);
  // Rozdziela przełączniki i ścieżki; nieznany przełącznik → komunikat danej komendy.
  function przel(c, znane, zly) {
    const f = {}, a = []; for (const x of c.args) { if (!x.s) { a.push(x.v); continue; } const s = x.v.slice(1).toLowerCase(); if (znane.includes(s) && s) f[s] = true; else { c.limit('flaga', x.v); c.err(zly(x.v.slice(1), x.v)); return null; } }
    return { f, a };
  }
  // Ścieżka taka, jaką widać po wejściu przez dowiązanie; bez dowiązań to po prostu prawdziwe miejsce
  const logiczna = (c, p, seg) => { const a = F.abs(c.m, p); return a.join('\\').toLowerCase() === seg.join('\\').toLowerCase() ? seg : a; };
  const zlaSkl = () => W.syntax, zlySw = s => 'Invalid switch - "' + s + '".', dzikie = s => /[*?]/.test(s);
  // Wzorzec albo ścieżka → {dir, seg, pre, l: [węzły], wz}; katalog traktowany jest jak katalog\*
  function zbior(c, p, opc) {
    opc = opc || {}; const i = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/'), /^[a-z]:/i.test(p) ? 1 : -1), pre = p.slice(0, i + 1), n = p.slice(i + 1);
    if (!dzikie(n)) { const r = c.get(p), lk = c.lget(p); if (r.node && r.node.d && !opc.plik) return { ...r, dir: r.node, pre: p.replace(/\\$/, '') + '\\', l: F.sort(c.m, r.node.k).filter(x => opc.ukryte || !x.h), katalog: true, wz: '*' }; const o = c.get(pre || '.'); return { ...r, dir: o.node && o.node.d ? o.node : null, seg: o.seg, pre, l: lk.node && lk.node.l !== undefined ? [lk.node] : r.node ? [r.node] : [], wz: n, blad: lk.node ? null : r.err }; }
    const r = c.get(pre || '.'); if (!r.node || !r.node.d) return { dir: null, seg: r.seg, pre, l: [], wz: n, blad: r.err === 'EDRIVE' ? r.err : 'ENOPATH' }; const re = F.glob(n === '*.*' ? '*' : n, true);
    return { dir: r.node, seg: r.seg, pre, wz: n, dzikie: true, l: F.sort(c.m, r.node.k).filter(x => re.test(x.n) && (opc.ukryte || !x.h)) };
  }
  CT.zbiorWin = zbior; CT.winNarz = { przel, pytaj, kal, godz };
  function* pytaj(c, t, ok) { for (;;) { const o = yield { k: 'line', p: t }; if (o === null) throw CT.PRZERWIJ; const z = o.trim()[0]; if (z && ok.includes(z.toLowerCase())) return z.toLowerCase(); } }

  def('cd chdir', wb, function* (c) {
    let r = c.raw.trim(); const d = /^\/d(\s+|$)/i.exec(r); if (d) r = r.slice(d[0].length); r = r.replace(/"/g, '').trim(); if (!r) { if (!d) c.ln(F.str(c.m, c.m.cwd)); return 0; } if (/^\/\S/.test(r) && !c.get(r).node) c.limit('flaga', r.split(/\s/)[0]);
    const x = c.get(r.replace(/^\.{3,}$/, '.')); if (x.err === 'EDRIVE') return c.err(W.nodrive); if (!x.node) return c.err(x.err === 'ENOTDIR' ? W.baddir : W.nopath); if (!x.node.d) return c.err(W.baddir); c.m = { ...c.m, cwd: logiczna(c, r.replace(/^\.{3,}$/, '.'), x.seg), prev: c.m.cwd }; return 0;
  });
  def('dir', wb, function* (c) {
    const o = przel(c, ['s', 'a', 'b'], s => 'Parameter format not correct - "' + s + '".'); if (!o) return 1; const f = o.f, a = o.a.length ? o.a : ['.']; let nag = false, brak = false, kod = 0, sum = [0, 0, 0], ost = [0, 0, 0];
    const wolne = () => String(licz(F.free(c.m) * 1024)), glowa = () => { if (!nag && !f.b) c.out(' Volume in drive C is ' + c.m.disk.label + '\n Volume Serial Number is ' + c.m.disk.serial + '\n'); nag = true; };
    const stopka = (p, b) => c.ln(String(p).padStart(16) + ' File(s) ' + licz(b).padStart(14) + ' bytes'), stopkaD = k => c.ln(String(k).padStart(16) + ' Dir(s) ' + (' ' + wolne()).padStart(15) + ' bytes free');
    const wpis = (x, n) => { if (x.l !== undefined) { c.out(kal(x.t) + '  ' + godz(x.t) + '    ' + (x.lt === 'J' ? '<JUNCTION>' : x.lt === 'D' ? '<SYMLINKD>' : '<SYMLINK>').padEnd(15)); c.out(x.n, 'link'); c.ln(' [' + x.l + ']'); return; } c.out(kal(x.t) + '  ' + godz(x.t) + (x.d ? '    <DIR>          ' : licz(F.size(c.m, x)).padStart(18) + ' ')); c.ln(n || x.n, x.d ? 'kat' : ''); };
    for (const p of a) {
      const z = zbior(c, p, { ukryte: f.a }); if (z.blad === 'EDRIVE') { kod = c.err(W.nopath); continue; } if (!z.dir && !(f.s && z.dzikie)) { kod = c.err(W.nofile); continue; } glowa(); if (z.l.length === 1 && z.l[0].h && !f.a) z.l = []; if (z.katalog) z.seg = logiczna(c, p, z.seg);
      const cale = z.katalog || z.wz === '*' || z.wz === '*.*', re = F.glob(z.wz === '*.*' ? '*' : z.wz, true), kolej = []; let traf = 0; ost = [0, 0, 0];
      const blok = (d, seg, l) => {
        if (f.b) { for (const x of l) { c.ln(f.s ? F.str(c.m, seg.concat(x.n)) : x.n, x.d ? 'kat' : ''); traf++; } return; } const kr = cale && seg.length; if (!l.length && !kr && !(cale && !f.s)) return; traf++;
        c.out('\n Directory of ' + F.str(c.m, seg) + '\n\n'); if (kr) { wpis(d, '.'); wpis(F.walk(c.m, seg.slice(0, -1)).node, '..'); } for (const x of l) wpis(x); const pl = l.filter(x => !x.d && !x.lt), b = pl.reduce((s, x) => s + F.size(c.m, x), 0), k = l.length - pl.length + (kr ? 2 : 0); stopka(pl.length, b); ost = [pl.length, b, k]; sum = sum.map((x, i) => x + ost[i]);
      };
      const idz = (d, seg) => { blok(d, seg, cale ? F.sort(c.m, d.k).filter(x => f.a || !x.h) : F.sort(c.m, d.k).filter(x => re.test(x.n) && (f.a || !x.h))); for (const x of F.sort(c.m, d.k)) if (x.d) idz(x, seg.concat(x.n)); };
      if (f.s) idz(z.dir, z.seg); else blok(z.dir, z.seg, z.l);
      if (!traf && !(f.b && cale)) { if (!f.b && !f.s) c.out('\n Directory of ' + F.str(c.m, z.seg) + '\n\n'); brak = true; ost = null; } else brak = false;
    }
    if (nag && !f.b && ost) { if (f.s) { c.out('\n     Total Files Listed:\n'); stopka(sum[0], sum[1]); stopkaD(sum[2]); } else stopkaD(ost[2]); } if (brak) kod = c.err('File Not Found'); return kod;
  });
  def('tree', function* (c) {
    const o = przel(c, ['f'], (s, v) => 'Invalid switch - ' + v); if (!o) return 1; if (o.a.length > 1) return c.err('Too many parameters - ' + o.a[1]); c.ln('Folder PATH listing for volume ' + c.m.disk.label); c.ln('Volume serial number is ' + c.m.disk.serial);
    const r = c.get(o.a[0] || '.'), pel = r.seg ? F.str(c.m, r.seg).toUpperCase() : o.a[0].toUpperCase(); c.ln(o.a.length ? pel : 'C:.', 'kat'); if (!r.node || !r.node.d) { c.ln('Invalid path - ' + pel.slice(2)); c.out('No subfolders exist \n\n'); return 0; }
    const idz = (x, w) => { const l = F.sort(c.m, x.k).filter(y => !y.h), k = l.filter(y => y.d), pl = l.filter(y => !y.d); if (o.f.f && pl.length) { const s = w + (k.length ? '│   ' : '    '); for (const y of pl) c.ln(s + y.n); c.ln(s); } k.forEach((y, i) => { const q = i === k.length - 1; c.out(w + (q ? '└───' : '├───')); c.ln(y.n, 'kat'); idz(y, w + (q ? '    ' : '│   ')); }); }; idz(r.node, ''); if (!r.node.k.some(y => y.d)) c.out('No subfolders exist \n\n'); return 0;
  });
  def('cls', { wbud: 1, bezEl: 1 }, function* (c) { c.env.czysc(); return 0; });

  // ---- pliki i katalogi
  def('mkdir md', wb, function* (c) {
    const o = przel(c, [], zlaSkl); if (!o) return 1; if (!o.a.length) return skl(c); let k = 0; const t = c.env.now();
    for (const p of o.a) {
      const bl = z => { k = c.err(z); if (o.a.length > 1) c.err('Error occurred while processing: ' + p + '.'); }, ab = F.abs(c.m, p); if (!ab) { bl(W.nodrive); continue; } if (/[<>"|?*]/.test(p) || /:/.test(p.slice(2))) { bl(W.badname); continue; } const r = F.walk(c.m, ab); if (r.node) { bl('A subdirectory or file ' + p + ' already exists.'); continue; } if (r.err === 'ENOTDIR') { bl(W.nopath); continue; }
      for (let i = 1; i <= ab.length; i++) { const q = F.walk(c.m, ab.slice(0, i)); if (!q.node) c.put(q.seg, F.dir(ab[i - 1], [], t)); }
    } return k;
  });
  function wstaw(c, seg, x, n, t) { const s = F.walk(c.m, seg.concat(n)), st = s.node; if (F.free(c.m) + (st ? F.du(c.m, st) : 0) < F.du(c.m, x)) return false; const kop = { ...x }; delete kop.r; c.put(seg.concat(st ? st.n : n), { ...kop, n: st ? st.n : n, t: t || x.t }); return true; }
  def('copy', wb, function* (c) {
    if (c.args.some(x => !x.s && x.v.includes('+'))) { // łączenie plików: copy a+b c
      const u = c.args.filter(x => !x.s).map(x => x.v).join(' ').replace(/\s*\+\s*/g, '+').split(' '), cz = u[0].split('+'); if (u.length !== 2) return skl(c); let t = '', n = 0; for (const p of cz) { const r = c.read(p); if (r.err) continue; c.ln(p); t += r.c; n++; } if (!n) return c.err(W.nofile); const b = c.write(u[1], t); if (b) { CT.cmd.bladPlik(c.sh, u[1], b); c.ln('        0 file(s) copied.'); return 1; } c.ln('        1 file(s) copied.'); return 0;
    }
    const o = przel(c, ['y', '-y'], zlaSkl); if (!o) return 1; if (!o.a.length || o.a.length > 2) return skl(c); const ile = n => { c.ln(String(n).padStart(9) + ' file(s) copied.'); return n ? 0 : 1; };
    if (/^nul$/i.test(o.a[0])) { const b = c.write(o.a[1] || '', ''); if (b) return c.err(W.nofile); return ile(1); }
    const z = zbior(c, o.a[0]), pl = z.l.map(x => { if (x.l === undefined) return x; const q = F.walk(c.m, z.seg.concat(x.n)).node; return q ? { ...q, n: x.n } : { d: 1 }; }).filter(x => !x.d); if (!pl.length) { if (z.katalog || z.dzikie) { c.ln(z.pre + z.wz + ' '); c.err(W.nofile); return ile(0); } return c.err(z.blad === 'ENOENT' || !z.blad ? W.nofile : W.nopath); }
    if (o.a[1] && /^nul$/i.test(o.a[1])) return ile(pl.length); const cel = o.a[1] || '.', C = c.get(cel), wK = C.node && C.node.d; if (!wK && (C.err && C.err !== 'ENOENT' || !C.node && /\\$/.test(cel))) { c.err(W.nopath); return ile(0); } if (dzikie(cel) || !wK && C.seg && /[<>"|?*]/.test(C.seg[C.seg.length - 1])) { c.err(W.badname); return ile(0); }
    let n = 0, wsz = !!o.f.y || !c.env.pytania && !o.f['-y'], zlacz = '';
    for (const x of pl) {
      if (z.katalog || z.dzikie) c.ln(z.pre + x.n); const seg = wK ? C.seg.concat(x.n) : C.seg, st = F.walk(c.m, seg).node; if (st === x) { c.err('The file cannot be copied onto itself.'); break; } if (st && (st.d || st.r)) { c.err(W.denied); break; }
      if (st && !wsz && !(n && !wK)) { const q = yield* pytaj(c, 'Overwrite ' + (wK ? cel.replace(/\\$/, '') + '\\' + x.n : cel) + '? (Yes/No/All): ', 'yna'); if (q === 'n') continue; if (q === 'a') wsz = true; }
      if (!wK && pl.length > 1) { zlacz += x.c; if (c.write(cel, zlacz)) { c.err(W.full); break; } n = 1; continue; } if (!wstaw(c, seg.slice(0, -1), x, seg[seg.length - 1])) { c.err(W.full); break; } n++;
    } return ile(n);
  });
  def('xcopy', function* (c) {
    const o = przel(c, ['s', 'e', 'i', 'y'], (s, v) => 'Invalid switch - ' + v), kon = n => { c.ln(n + ' File(s) copied'); return 0; }; if (!o) return 4; if (!o.a.length || o.a.length > 2) { c.err('Invalid number of parameters'); kon(0); return 4; } const rek = o.f.s || o.f.e, z = zbior(c, o.a[0]), cel = (o.a[1] || '.');
    if (!z.dir || !z.l.length && !z.katalog) { c.err('File not found - ' + z.wz); kon(0); return 4; } let C = c.get(cel); if (C.err && C.err !== 'ENOENT' && C.err !== 'ENOPATH') { c.err('Invalid path'); kon(0); return 4; } const t = c.env.now();
    let kat = C.node ? C.node.d : /\\$/.test(cel) || o.f.i && (z.katalog || z.dzikie); if (!C.node && !kat) { const q = yield* pytaj(c, 'Does ' + cel + ' specify a file name\nor directory name on the target\n(F = file, D = directory)? ', 'fd'); kat = q === 'd'; }
    if (z.katalog && C.seg.length > z.seg.length && z.seg.every((x, i) => F.same(c.m, x, C.seg[i])) && rek) { c.err('Cannot perform a cyclic copy'); kon(0); return 4; }
    const kats = seg => { for (let i = 1; i <= seg.length; i++) { const q = F.walk(c.m, seg.slice(0, i)); if (!q.node) c.put(q.seg, F.dir(seg[i - 1], [], t)); } }; let n = 0, wsz = !!o.f.y; const pre = z.pre === '' ? 'C:' : z.pre, re = F.glob(z.wz === '*.*' ? '*' : z.wz, true);
    const idz = function* (d, seg, s, l) {
      if (kat && (l.some(x => !x.d) || o.f.e)) kats(seg);
      for (const x of l.filter(y => !y.d && y.l === undefined)) { const cs = kat ? seg.concat(x.n) : C.seg, st = F.walk(c.m, cs); if (!kat) kats(cs.slice(0, -1)); if (st.node && !wsz) { const q = yield* pytaj(c, 'Overwrite ' + F.str(c.m, st.seg) + ' (Yes/No/All)? ', 'yna'); if (q === 'n') continue; if (q === 'a') wsz = true; } c.ln(s + x.n); if (!wstaw(c, cs.slice(0, -1), x, cs[cs.length - 1])) { c.err('Insufficient disk space'); return false; } n++; }
      if (rek) for (const x of F.sort(c.m, d.k)) if (x.d && !x.h) if ((yield* idz(x, seg.concat(x.n), s.replace(/^C:$/, '') + x.n + '\\', F.sort(c.m, x.k).filter(y => !y.h && (y.d || re.test(y.n))))) === false) return false; return true;
    }; yield* idz(z.dir, C.seg, pre, z.l); return kon(n);
  });
  def('move', wb, function* (c) {
    const o = przel(c, ['y', '-y'], zlaSkl); if (!o) return 1; if (!o.a.length || o.a.length > 2) return skl(c); const lnk = !dzikie(o.a[0]) && (c.lget(o.a[0]).node || {}).l !== undefined, z = zbior(c, o.a[0], { plik: lnk }); let l = z.dzikie ? z.l.filter(x => !x.d) : z.l; const zr = z.katalog ? F.walk(c.m, z.seg).node : null, segZ = z.seg;
    if (!zr && !l.length) return c.err(z.dzikie ? 'A duplicate file name exists, or the file\ncannot be found.' : z.blad === 'ENOENT' ? W.nofile : W.nopath); const cel = o.a[1] || '.', C = c.get(cel), wK = C.node && C.node.d;
    if (!C.node && (C.err !== 'ENOENT' || /\\$/.test(cel) && !zr)) { c.err(W.nopath); c.ln('        0 ' + (zr ? 'dir' : 'file') + '(s) moved.'); return 1; } if (dzikie(cel)) return c.err(W.badname);
    if (zr) {
      const n = segZ[segZ.length - 1], seg = wK && C.node !== zr ? C.seg.concat(n) : C.seg; if (!segZ.length || C.node === zr || seg.length > segZ.length && segZ.every((x, i) => F.same(c.m, x, seg[i])) || C.node && !wK || F.walk(c.m, seg).node) { c.err(W.denied); return 1; } if (segZ.every((x, i) => F.same(c.m, x, c.m.cwd[i] || ''))) return c.err(W.used);
      c.put(segZ, null); c.put(seg, { ...zr, n: seg[seg.length - 1] }); c.ln('        1 dir(s) moved.'); return 0;
    }
    let k = 0, wsz = !!o.f.y || !c.env.pytania && !o.f['-y'];
    for (const x of l) {
      const seg = wK ? C.seg.concat(x.n) : C.seg, sz = segZ.concat(x.n), q = F.walk(c.m, seg); if (z.dzikie) c.ln(F.str(c.m, sz)); if (q.node === x) { k++; continue; } if (q.node && (q.node.d || q.node.r)) { c.err(W.denied); break; }
      if (q.node && !wsz) { const p = yield* pytaj(c, 'Overwrite ' + F.str(c.m, q.seg) + '? (Yes/No/All): ', 'yna'); if (p === 'n') continue; if (p === 'a') wsz = true; } c.put(sz, null); c.put(q.node ? q.seg : seg, { ...x, n: seg[seg.length - 1] }); k++;
    } c.ln('        ' + k + ' file(s) moved.'); return 0;
  });
  def('ren rename', wb, function* (c) {
    const o = przel(c, [], zlaSkl); if (!o) return 1; if (o.a.length !== 2 || /[\\\/:]/.test(o.a[1])) return skl(c); const [p, n] = o.a, z = zbior(c, p, { plik: true }); if (!z.l.length) return c.err(z.blad && z.blad !== 'ENOENT' ? W.nopath : W.nofile);
    const nowa = s => { if (!dzikie(n)) return n; const rz = x => { const i = x.lastIndexOf('.'); return i < 0 ? [x, ''] : [x.slice(0, i), x.slice(i + 1)]; }, [a1, a2] = rz(s), [w1, w2] = rz(n), wst = (w, a) => { let r = ''; for (let i = 0; i < w.length; i++) { if (w[i] === '*') return r + a.slice(i); r += w[i] === '?' ? a[i] || '' : w[i]; } return r; }, r2 = wst(w2, a2); return wst(w1, a1) + (r2 ? '.' + r2 : ''); }; let k = 0;
    for (const x of z.l) { if (z.dzikie && x.d) continue; const m = nowa(x.n), q = F.walk(c.m, z.seg.concat(m)); if (/[<>"|]/.test(m)) return c.err(W.badname); if (q.node && q.node !== x) { k = c.err('A duplicate file name exists, or the file\ncannot be found.'); continue; } if (x.d && z.seg.concat(x.n).every((y, i) => F.same(c.m, y, c.m.cwd[i] || ''))) return c.err(W.used); c.put(z.seg.concat(x.n), null); c.put(z.seg.concat(m), { ...x, n: m }); } return k;
  });
  def('del erase', { wbud: 1, niszczy: 1 }, function* (c) {
    const o = przel(c, ['s', 'q', 'f', 'a'], zlySw); if (!o) return 1; if (!o.a.length) return skl(c); let k = 0, juz = 0;
    for (const p of o.a) {
      const z = zbior(c, p); if (!z.dir || z.blad === 'ENOTDIR') { k = c.err(z.blad === 'EDRIVE' ? W.nopath : W.nofile); continue; } const cale = z.katalog || z.wz === '*' || z.wz === '*.*', re = F.glob(z.wz === '*.*' ? '*' : z.wz, true), pel = F.str(c.m, z.seg);
      if (cale && !o.f.q && (yield* pytaj(c, pel.replace(/\\$/, '') + '\\' + z.wz + ', Are you sure (Y/N)? ', 'yn')) === 'n') { k = 1; continue; } let n = 0;
      const idz = (d, seg) => { for (const x of F.sort(c.m, d.k)) if (!x.d && (!x.h || o.f.a) && re.test(x.n)) { if (x.r && !o.f.f) { c.ln(F.str(c.m, seg.concat(x.n))); c.err(W.denied); n++; continue; } c.put(seg.concat(x.n), null); n++; if (o.f.s) c.ln('Deleted file - ' + F.str(c.m, seg.concat(x.n))); } if (o.f.s) for (const x of F.sort(c.m, d.k)) if (x.d) idz(x, seg.concat(x.n)); }; idz(z.dir, z.seg); juz += n;
      if (!n && !cale && !juz && o.a.length === 1) c.err('Could Not Find ' + F.str(c.m, z.seg.concat(z.wz)));
    } return k;
  });
  def('rmdir rd', { wbud: 1, niszczy: 1 }, function* (c) {
    const o = przel(c, ['s', 'q'], zlySw); if (!o) return 1; if (!o.a.length) return skl(c); let k = 0;
    for (const p of o.a) {
      if (dzikie(p)) { k = c.err(W.badname); continue; } if (o.f.s && !o.f.q && (yield* pytaj(c, p + ', Are you sure (Y/N)? ', 'yn')) === 'n') { k = 1; continue; } const r = c.lget(p); if (!r.node) { k = c.err(r.err === 'ENOENT' ? W.nofile : W.nopath); continue; } if (r.node.l !== undefined && r.node.lt) { c.put(r.seg, null); continue; } if (!r.node.d) { k = c.err(W.baddir); continue; }
      if (r.node.k.length && !o.f.s) { k = c.err(W.notempty); continue; } if (r.seg.every((x, i) => F.same(c.m, x, c.m.cwd[i] || ''))) { if (o.f.s) c.put(r.seg, { ...r.node, k: [] }); k = c.err(W.used); continue; } c.put(r.seg, null);
    } return k;
  });

  // ---- czytanie i edycja
  def('type', wb, function* (c) {
    const o = przel(c, [], zlaSkl); if (!o) return 1; if (!o.a.length) return skl(c); let k = 0; const w = o.a.length > 1;
    for (const p of o.a) {
      if (/^nul$/i.test(p)) continue; const z = dzikie(p) ? zbior(c, p) : null, l = z ? z.l.filter(x => !x.d).map(x => ({ n: z.pre + x.n, r: c.read(z.pre + x.n) })) : [{ n: p, r: c.read(p) }]; if (!l.length) { k = c.err(W.nofile); continue; }
      for (const x of l) { if (x.r.err) { k = c.err(x.r.err === 'EISDIR' || x.r.err === 'EACCES' ? W.denied : x.r.err === 'ENOENT' ? W.nofile : W.nopath); if (w && x.r.err !== 'ENOPATH') c.err('Error occurred while processing: ' + x.n + '.'); continue; } if (w || z) c.sh.emit('\n' + x.n + '\n\n\n', 'nagl'); c.out(x.r.c); }
    } return k;
  });
  def('more', function* (c) {
    const o = przel(c, [], (s, v) => 'Invalid switch - ' + v); if (!o) return 1; let t = ''; if (!o.a.length) t = yield* c.wejscie(); for (const p of o.a) { const r = c.read(p); if (r.err) return c.err('Cannot access file ' + (F.abs(c.m, p) ? F.str(c.m, F.abs(c.m, p)) : p)); t += r.c; }
    if (!c.tty) { c.out(t); return 0; } const l = t.match(/[^\n]*\n|[^\n]+$/g) || [], str = Math.max(5, c.env.rows - 2); let i = 0; c.out(l.slice(0, str).join('')); i = str;
    while (i < l.length) { const z = yield { k: 'key', p: '-- More  (' + Math.floor(i * 100 / l.length) + '%) -- ' }; if (z === null) throw CT.PRZERWIJ; if (z === 'q') break; const ile = z === 'Enter' ? 1 : str; c.out(l.slice(i, i + ile).join('')); i += ile; } return 0;
  });
  def('echo', { wbud: 1, bezEl: 1 }, function* (c) { let r = c.raw; if (/^[.:,;\/\\([+\]=]/.test(r) || /^\s/.test(r)) { const krop = r[0] === '.' || r[0] === ':'; r = r.slice(1); if (!r.trim() && !krop) { c.ln(c.sh.echo ? 'ECHO is on.' : 'ECHO is off.'); return 0; } } else if (!r) { c.ln(c.sh.echo ? 'ECHO is on.' : 'ECHO is off.'); return 0; } const oo = /^\s*(on|off)\s*$/i.exec(r); if (oo) { c.sh.echo = /on/i.test(oo[1]); if (!c.sh.bat) c.sh.echo = true; return 0; } c.ln(r); return 0; });
  def('notepad', function* (c) { const p = c.args.map(x => x.v).join(' '); let n = p, t = ''; if (p) { let r = c.read(p); if (r.err === 'ENOENT' && !/\.[^\\]*$/.test(p)) { n = p + '.txt'; r = c.read(n); } if (r.err === 'EISDIR') return c.err(W.denied); if (r.err && r.err !== 'ENOENT') return c.err(W.nopath); t = r.c || ''; } yield { k: 'edit', app: 'notepad', n, t, zapisz: (naz, tx) => { const b = c.write(naz, tx); if (!b) c.sh.ev('edycja', { p: naz }); return b ? b === 'ENOSPC' ? W.full : W.nopath : null; } }; return 0; });

  // ---- wyszukiwanie i sortowanie
  function plikiZ(c, p) { if (!dzikie(p)) { const r = c.read(p); return [{ n: p, ...r }]; } const z = zbior(c, p, { ukryte: true }); return z.l.filter(x => !x.d).map(x => ({ n: z.pre + x.n, c: x.c, node: x })); }
  def('find', function* (c) {
    const f = {}; let w = null; const a = [], zl = t => { c.err('FIND: ' + t); return 2; }; for (const x of c.args) { if (x.s) { const s = x.v.slice(1).toLowerCase(); if ('incv'.includes(s) && s.length === 1) f[s] = 1; else { c.limit('flaga', x.v); return zl('Invalid switch'); } } else if (w === null) { if (!x.q) return zl('Parameter format not correct'); w = x.v; } else a.push(x.v); }
    if (w === null || new RegExp('"[^"]*"[^\\s]').test(c.raw)) return zl('Parameter format not correct'); const sz = f.i ? w.toLowerCase() : w; let traf = 0, zle = 0;
    const szukaj = (t, n) => { const l = CT.linie(t).map((x, i) => [i + 1, x]).filter(([, x]) => (w === '' ? false : (f.i ? x.toLowerCase() : x).includes(sz)) !== !!f.v); traf += l.length; if (n !== null) c.ln('\n---------- ' + n.toUpperCase() + (f.c ? ': ' + l.length : '')); else if (f.c) c.ln(l.length); if (!f.c) for (const [i, x] of l) c.ln((f.n ? '[' + i + ']' : '') + x); };
    if (!a.length) szukaj(yield* c.wejscie(), null); for (const p of a) { const l = plikiZ(c, p); if (!l.length) { c.err('File not found - ' + p.toUpperCase()); zle = 1; } for (const x of l) if (x.err) { c.err((x.err === 'EISDIR' ? 'Access denied - ' : 'File not found - ') + x.n.toUpperCase()); zle = 1; } else szukaj(x.c, x.n); } return zle || !traf ? 1 : 0;
  });
  CT.wzorWin = (w, dosl, i) => { let r = ''; for (let j = 0; j < w.length; j++) { const z = w[j]; if (dosl) { r += z.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&'); continue; } if (z === '\\' && j + 1 < w.length) r += w[++j].replace(/[^\w<>]/, '\\$&').replace(/[<>]/, '\\b'); else if ('+?|(){}'.includes(z)) r += '\\' + z; else if (z === '[' && w.indexOf(']', j) > 0) { const e = w.indexOf(']', j); r += '[' + w.slice(j + 1, e).replace(/[\\[]/g, '\\$&') + ']'; j = e; } else if (z === '[') r += '\\['; else r += z; } return new RegExp(r, i ? 'i' : ''); };
  def('findstr', function* (c) {
    const f = {}; let w = []; const a = []; let raw = c.raw.match(/(?:[^\s"]|"[^"]*"?)+/g) || [];
    for (const x of raw) { const v = x.replace(/"/g, ''); if (/^\/c:/i.test(x)) { w.push([v.slice(3), true]); continue; } if (x[0] === '/' && x.length > 1) { for (const z of v.slice(1).toLowerCase()) if ('ins'.includes(z)) f[z] = 1; else { c.limit('flaga', '/' + z); c.err('FINDSTR: /' + z + ' ignored'); break; } continue; } a.push(v); }
    if (!w.length) { if (!a.length) { c.err('FINDSTR: Bad command line'); return 2; } w = a.shift().split(' ').filter(Boolean).map(x => [x, false]); if (!w.length) w = [['', true]]; } let re; try { re = w.map(([x, d]) => CT.wzorWin(x, d, f.i)); } catch (e) { re = w.map(([x]) => CT.wzorWin(x, true, f.i)); } let traf = 0;
    const szukaj = (t, n) => CT.linie(t).forEach((l, i) => { if (!re.some(r => r.test(l))) return; traf++; c.ln((n ? n + ':' : '') + (f.n ? i + 1 + ':' : '') + l); }); if (!a.length) szukaj(yield* c.wejscie(), '');
    for (const p of a) {
      if (f.s) { const i = p.lastIndexOf('\\'), pre = p.slice(0, i + 1), wz = F.glob(p.slice(i + 1) === '*.*' ? '*' : p.slice(i + 1), true), r = c.get(pre || '.'); const idz = (d, s) => { const l = F.sort(c.m, d.k); for (const x of l) if (!x.d && wz.test(x.n)) szukaj(x.c, s + x.n); for (const x of l) if (x.d) idz(x, s + x.n + '\\'); }; if (r.node && r.node.d) idz(r.node, pre); continue; }
      const l = plikiZ(c, p); for (const x of l) if (x.err) c.err('FINDSTR: Cannot open ' + x.n); else szukaj(x.c, a.length > 1 || dzikie(p) ? x.n : ''); if (!l.length) c.err('FINDSTR: Cannot open ' + p);
    } return traf ? 0 : 1;
  });
  def('sort', function* (c) {
    const o = przel(c, ['r'], () => 'Invalid switch.'); if (!o) return 1; if (o.a.length > 1) return c.err('Input file specified two times.'); let t; if (o.a.length) { const r = c.read(o.a[0]); if (r.err) return c.err(o.a[0] + (r.err === 'EISDIR' ? W.denied : r.err === 'ENOENT' ? W.nofile : W.nopath)); t = r.c; } else t = yield* c.wejscie();
    const kl = x => x.toLowerCase(), por = (a, b) => { const p = kl(a), q = kl(b); return p < q ? -1 : p > q ? 1 : 0; }; const l = CT.linie(t).map((x, i) => [x, i]).sort((a, b) => por(a[0], b[0]) || a[1] - b[1]).map(x => x[0]); if (o.f.r) l.reverse(); for (const x of l) c.ln(x); return 0;
  });

  // ---- system
  def('whoami', function* (c) { if (c.args.length) { c.limit('flaga', c.args[0].v); c.err("ERROR: Invalid argument/option - '" + c.args[0].v + "'."); return c.err('Type "WHOAMI /?" for usage.'); } c.ln((c.m.host + '\\' + c.m.user).toLowerCase()); return 0; });
  def('hostname', function* (c) { if (c.args.length) { c.err('sethostname: Use the Network Control Panel Applet to set hostname.'); return c.err('hostname -s is not supported.'); } c.ln(c.m.host); return 0; });
  const zegar = (nazwa, teraz, skrot) => function* (c) {
    const t = c.env.now(), a = c.args[0]; if (a && a.s && a.v.toLowerCase() === '/t') { c.ln(skrot(t)); return 0; } if (a && a.s) c.limit('flaga', a.v); let w = a ? a.v : null; if (w === null) c.ln('The current ' + nazwa + ' is: ' + teraz(t));
    for (;;) { if (w !== null) { if (!w.trim()) return 0; if (nazwa === 'date' ? /^\d{1,2}[-.\/]\d{1,2}[-.\/](\d\d|\d{4})$/.test(w.trim()) : /^\d{1,2}(:\d\d){0,2}([.,]\d+)?$/.test(w.trim())) { c.limit('zegar', w.trim()); return 0; } c.ln('The system cannot accept the ' + nazwa + ' entered.'); } w = yield { k: 'line', p: 'Enter the new ' + nazwa + ': ' + (nazwa === 'date' ? '(dd-mm-yy) ' : '') }; if (w === null) throw CT.PRZERWIJ; }
  };
  def('date', wb, zegar('date', t => CT.dataWin(t) + ' ', t => CT.dataWin(t) + ' ')); def('time', wb, zegar('time', t => CT.czasWin(t), godz));
  def('ver', wb, function* (c) { c.ln('\n' + c.m.ver); return 0; });
  def('systeminfo', function* (c) {
    if (c.args.length) { c.limit('flaga', c.args[0].v); c.err("ERROR: Invalid argument/option - '" + c.args[0].v + "'."); return c.err('Type "SYSTEMINFO /?" for usage.'); } const w = [['Host Name', c.m.host], ['OS Name', 'Microsoft Windows 11 Pro'], ['OS Version', c.m.ver.replace(/^.*Version ([\d.]+)\]$/, (x, v) => v.split('.').slice(0, 3).join('.') + ' N/A Build ' + v.split('.')[2])], ['OS Configuration', 'Standalone Workstation'], ['System Manufacturer', 'Kapibara Computers'], ['System Model', 'Bagno 3000'], ['System Type', 'x64-based PC'], ['Total Physical Memory', '16' + '\u00a0' + '384 MB'], ['Available Physical Memory', '9' + '\u00a0' + '120 MB'], ['Domain', 'WORKGROUP']]; c.ln(); for (const [a, b] of w) c.ln((a + ':').padEnd(27) + b); return 0;
  });
  def('fsutil', function* (c) {
    const a = c.args.map(x => x.v.toLowerCase()), lista = (t, l) => { c.ln('---- ' + t + 'Commands Supported ----\n'); for (const [n, o] of l) c.ln(CT.zawin(n.padEnd(18) + o, c.tty ? c.env.cols : 0, 18)); }, G = () => lista('', [['volume', 'Volume management']]), V = () => lista('VOLUME ', [['diskFree', 'Query the free space of a volume']]);
    if (!a[0]) { G(); return 0; } if (a[0] !== 'volume') { c.limit('flaga', c.args[0].v); c.ln(c.args[0].v + ' is an invalid parameter.'); G(); return 1; } if (!a[1]) { V(); return 0; } if (a[1] !== 'diskfree') { c.limit('flaga', c.args[1].v); c.ln(c.args[1].v + ' is an invalid parameter.'); V(); return 1; }
    if (!a[2]) { c.ln('Usage: fsutil volume diskFree <volume pathname>\n   Eg: fsutil volume diskFree C:'); return 0; } if (!/^c:\\?$/.test(a[2])) return c.err('Error 2: ' + W.nofile); const w = F.free(c.m) * 1024, r = c.m.disk.size * 1024, gb = x => ' (' + (x / 1024 ** 3).toFixed(1).replace('.', ',') + ' GB)', l = licz(r).length;
    c.ln('Total free bytes                : ' + licz(w).padStart(l) + gb(w)); c.ln('Total bytes                     : ' + licz(r) + gb(r)); c.ln('Total quota free bytes          : ' + licz(w).padStart(l) + gb(w)); return 0;
  });
  def('format', { niszczy: 1 }, function* (c) {
    const d = c.args.find(x => !x.s), z = c.args.find(x => x.s && !/^\/q$/i.test(x.v)); if (z) { c.limit('flaga', z.v); return c.err('Invalid switch - ' + z.v); } if (!d) return c.err('Required parameter missing - '); if (!/^c:$/i.test(d.v)) return c.err(/^[a-z]:$/i.test(d.v) ? 'Cannot find the drive ' + d.v.toUpperCase() : 'Invalid drive specification.');
    c.out('The type of the file system is NTFS.\n\nWARNING, ALL DATA ON NON-REMOVABLE DISK\nDRIVE C: WILL BE LOST!\n'); if ((yield* pytaj(c, 'Proceed with Format (Y/N)? ', 'yn')) === 'n') return 5; c.sh.ev('korzen', {}); c.put([], null); return 0;
  });

  // ---- sieć (udawana)
  def('ping', function* (c) {
    const uz = () => c.err('\nUsage: ping [-t] [-n count] target_name\n'); let ile = 4, n = null; if (!c.args.length) return uz();
    for (let i = 0; i < c.args.length; i++) { const v = c.args[i].v; if (/^[-\/]/.test(v)) { const s = v.slice(1).toLowerCase(); if (s === 't') ile = Infinity; else if (s === 'n') { const w = c.args[++i]; if (!w) return c.err('Value must be supplied for option ' + v + '.'); if (!/^\d+$/.test(w.v) || !+w.v) return c.err('Bad value for option ' + v + ', valid range is from 1 to 4294967295.'); ile = +w.v; } else { c.limit('flaga', v); c.err('Bad option ' + v + '.\n'); return uz(); } } else if (n === null) n = v; }
    if (n === null) return c.err('IP address must be specified.'); const h = CT.host(c.m, n); if (!h) return c.err('Ping request could not find host ' + n + '. Please check the name and try again.'); c.sh.ev('ping', { n: h.n, ip: h.ip, zyje: h.zyje });
    c.ln('\nPinging ' + (n === h.ip ? h.ip : h.n + ' [' + h.ip + ']') + ' with 32 bytes of data:'); let i = 0, stop = false; const cz = []; while (i < ile && !stop) { i++; if (h.zyje) { const t = Math.floor(h.ms * (1 + (i % 3) / 2)); cz.push(t); c.ln('Reply from ' + h.ip + ': bytes=32 time' + (t ? '=' + t : '<1') + 'ms TTL=' + (h.ip === '127.0.0.1' ? 128 : 64)); } else { stop = (yield { k: 'sleep', ms: 1500, bezKonca: ile === Infinity }) === 'stop'; if (!stop) c.ln('Request timed out.'); } if (i < ile && !stop) stop = (yield { k: 'sleep', ms: h.zyje ? 1000 : 1, bezKonca: ile === Infinity }) === 'stop'; }
    c.ln('\nPing statistics for ' + h.ip + ':\n    Packets: Sent = ' + i + ', Received = ' + cz.length + ', Lost = ' + (i - cz.length) + ' (' + Math.floor((i - cz.length) * 100 / i) + '% loss),'); if (cz.length) c.ln('Approximate round trip times in milli-seconds:\n    Minimum = ' + Math.min(...cz) + 'ms, Maximum = ' + Math.max(...cz) + 'ms, Average = ' + Math.floor(cz.reduce((a, b) => a + b) / cz.length) + 'ms'); if (stop) { c.ln('Control-C'); return 1; } return cz.length ? 0 : 1;
  });
  def('ipconfig', function* (c) {
    const a = c.args[0], n = c.m.net; if (a && !(a.s && a.v.toLowerCase() === '/all')) { c.limit('flaga', a.v); return c.err('\nError: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/?] [/all]\n'); } const w = (k, v, cls) => { c.out('   ' + k + ' : '); c.ln(v, cls); };
    c.ln('\nWindows IP Configuration\n'); if (a) { w('Host Name . . . . . . . . . . . .', c.m.host); w('Primary Dns Suffix  . . . . . . .', ''); w('Node Type . . . . . . . . . . . .', 'Hybrid'); w('IP Routing Enabled. . . . . . . .', 'No'); w('WINS Proxy Enabled. . . . . . . .', 'No'); c.ln(); }
    c.ln('\nEthernet adapter Ethernet:\n'); w('Connection-specific DNS Suffix  .', 'lan'); if (a) { w('Description . . . . . . . . . . .', 'Intel(R) Ethernet Connection'); w('Physical Address. . . . . . . . .', n.mac.toUpperCase().replace(/:/g, '-')); w('DHCP Enabled. . . . . . . . . . .', 'No'); w('Autoconfiguration Enabled . . . .', 'Yes'); }
    w('IPv4 Address. . . . . . . . . . .', n.ip + (a ? '(Preferred)' : ''), 'ip'); w('Subnet Mask . . . . . . . . . . .', n.mask); w('Default Gateway . . . . . . . . .', n.gw); if (a) w('DNS Servers . . . . . . . . . . .', n.gw); return 0;
  });
  def('help', function* (c) { const n = c.args[0] && c.args[0].v.toLowerCase(); if (!n) { c.ln(CT.L(c.env.lang, 'Komendy, które zna ten symulator:', 'Commands this simulator knows:')); CT.listaPomocy(c, 'windows'); return 1; } const k = CT.REJ.windows[n], t = k && CT.pomoc('windows', k.nazwa, c.env.lang, '', c.tty ? c.env.cols : 0); if (!t) { c.ln('This command is not supported by the help utility.  Try "' + n + ' /?".'); return 0; } c.out(t); return 0; });
})(globalThis.CT);
