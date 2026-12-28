/* CappyTerminal – parser wiersza poleceń Windows (cmd): znaki specjalne, bloki, if, for i pliki .bat. Z tego samego parsera korzysta retro DOS. */
(function (CT) {
  'use strict';
  const F = CT.FS, C = CT.cmd = { nazwa: 'cmd', dalej: 'More? ' };
  const W = CT.W = { nofile: 'The system cannot find the file specified.', nopath: 'The system cannot find the path specified.', denied: 'Access is denied.', notempty: 'The directory is not empty.', baddir: 'The directory name is invalid.', badname: 'The filename, directory name, or volume label syntax is incorrect.', syntax: 'The syntax of the command is incorrect.', nodrive: 'The system cannot find the drive specified.', full: 'There is not enough space on the disk.', used: 'The process cannot access the file because it is being used by another process.' };
  const zle = t => ({ skladnia: [t] }), niespodz = z => zle(z + ' was unexpected at this time.'), DALEJ = () => ({ niepelne: 1, skladnia: [] });
  const rej = m => CT.REJ[m.os];

  // %ZMIENNA%, %ZMIENNA:a=b%, %ZMIENNA:~0,3%, a w pliku .bat także %1, %* i %%
  C.procenty = (sh, s, bat) => {
    let w = '', i = 0; const a = sh.par.a;
    while (i < s.length) {
      if (s[i] !== '%') { w += s[i++]; continue; }
      if (bat) {
        if (s[i + 1] === '%') { w += '%'; i += 2; continue; } const p = /^%(\*|~([a-z]*)(\d)|(\d))/i.exec(s.slice(i));
        if (p) { i += p[0].length; if (p[1] === '*') { w += (sh.par.cale || a).join(' '); continue; } const n = p[3] || p[4], x = n === '0' ? sh.par.n : a[n - 1] || ''; w += p[3] !== undefined ? C.czesci(sh, x, p[2], n === '0' ? sh.par.plik : null) : x; continue; }
      }
      const j = s.indexOf('%', i + 1); if (j < 0) { if (!bat) w += '%'; i++; continue; }
      const q = s.slice(i + 1, j), m = /^([^:]+)(?::(.*))?$/.exec(q); let v = m ? C.zmienna(sh, m[1]) : null;
      if (v !== null && m[2] !== undefined) { const c = /^~(-?\d+)(?:,(-?\d+))?$/.exec(m[2]), z = /^(\*?)([^=]+)=(.*)$/.exec(m[2]); if (c) { const od = +c[1] < 0 ? Math.max(0, v.length + +c[1]) : +c[1]; v = c[2] === undefined ? v.slice(od) : +c[2] < 0 ? v.slice(od, v.length + +c[2]) : v.slice(od, od + +c[2]); } else if (z) { const re = new RegExp((z[1] ? '^[^]*?' : '') + z[2].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), z[1] ? 'i' : 'gi'); v = v.replace(re, () => z[3]); } }
      if (v !== null) { w += v; i = j + 1; } else if (bat) i = j + 1; else { w += '%'; i++; }
    }
    return w;
  };
  C.zmienna = (sh, n) => {
    const N = n.toUpperCase(); for (const k in sh.m.env) if (k.toUpperCase() === N) return sh.m.env[k];
    if (N === 'CD') return F.str(sh.m, sh.m.cwd); if (N === 'DATE') return CT.dataWin(sh.env.now()); if (N === 'TIME') return CT.czasWin(sh.env.now()); if (N === 'ERRORLEVEL') return String(sh.el); if (N === 'RANDOM') return String((sh.env.los ? sh.env.los() : Math.random()) * 32768 | 0); return null;
  };
  C.ustaw = (sh, n, v) => { const e = { ...sh.m.env }; let k = n; for (const x in e) if (x.toUpperCase() === n.toUpperCase()) { k = x; delete e[x]; } if (v !== null) e[k] = v; sh.m = { ...sh.m, env: e }; sh.ev('zmienna', { n, w: v }); };
  // ~nx i podobne: części ścieżki
  C.czesci = (sh, x, mod, seg0) => {
    x = x.replace(/^"(.*)"$/, '$1'); if (!mod) return x; const seg = seg0 || F.get(sh.m, x).seg || F.abs(sh.m, x) || [], n = seg[seg.length - 1] || '', k = n.lastIndexOf('.'), M = mod.toLowerCase(), node = F.walk(sh.m, seg).node; if (M.includes('f')) return F.str(sh.m, seg);
    let w = ''; if (M.includes('z')) w += node && !node.d ? F.size(sh.m, node) : ''; if (M.includes('d')) w += 'C:'; if (M.includes('p')) w += '\\' + seg.slice(0, -1).map(y => y + '\\').join(''); if (M.includes('n')) w += k > 0 ? n.slice(0, k) : n; if (M.includes('x')) w += k > 0 ? n.slice(k) : ''; return w;
  };

  C.parsuj = (s, sh, bat) => {
    if (!bat) s = C.procenty(sh, s, false); let i = 0, gl = 0;
    const biel = nl => { while (i < s.length && (/[ \t,;=\r]/.test(s[i]) || nl && s[i] === '\n')) i++; };
    const lista = (jeden) => {
      const plan = []; let op = '&', wym = null;
      for (;;) {
        biel(!jeden); if (i >= s.length) { if (wym) throw gl ? DALEJ() : zle(W.syntax); break; } if (s[i] === '\n') break; if (gl && s[i] === ')') { if (wym) throw niespodz(')'); break; }
        const z = /^(&&|\|\||[|&])/.exec(s.slice(i)); if (z) throw niespodz(z[0]);
        const pot = [polecenie()]; for (;;) { biel(); if (s[i] !== '|' || s[i + 1] === '|') break; i++; biel(); if (i >= s.length) throw zle(W.syntax); const y = /^(&&|\|\||[|&])/.exec(s.slice(i)); if (y) throw niespodz(y[0]); pot.push(polecenie()); }
        plan.push({ op, potok: pot }); const y = /^(&&|\|\||&)/.exec(s.slice(i)); if (y) { op = y[0]; i += op.length; wym = op !== '&'; } else if (s[i] === '\n' && !jeden) { i++; op = '&'; wym = null; } else break;
      }
      return plan;
    };
    const cel = red => { // stoi na < albo >; cyfra przed znakiem jest już zdjęta
      const z = s[i], o = s[i + 1] === z && z === '>' ? '>>' : z; i += o.length; while (s[i] === ' ' || s[i] === '\t') i++;
      if (s[i] === '&') { const f = red.fd; const c = /^&([12])/.exec(s.slice(i)); if (!c || z === '<') throw { granica: o + '&' }; i += 2; return f === 2 && c[1] === '1' ? { op: '2>&1' } : f !== 2 && c[1] === '2' ? { op: '1>&2' } : null; }
      let p = '', q = false; while (i < s.length && (q || !/[\s|&<>,;=)]/.test(s[i]) || s[i] === ')' && !gl)) { if (s[i] === '"') q = !q; else if (s[i] === '^' && !q) p += s[++i] || ''; else p += s[i]; i++; }
      if (!p) throw i < s.length && s[i] !== '\n' ? niespodz(s[i]) : zle(W.syntax); return { op: o, p, ...(red.fd === 2 ? { fd: 2 } : {}) };
    };
    const przek = e => { for (;;) { biel(); const c = /^([012]?)[<>]/.exec(s.slice(i)); if (!c) return; if (c[1]) i++; const r = cel({ fd: +c[1] || 1 }); if (r) e.red.push(r); } };
    const slowo = () => { biel(); let t = '', q = false; while (i < s.length && (q || !/[\s()]/.test(s[i]) && !(s[i] === '=' && s[i + 1] === '='))) { if (s[i] === '"') q = !q; if (s[i] === '^' && !q) i++; t += s[i] || ''; i++; } return t; };
    const reszta = () => { const p = lista(true); if (!p.length) { if (i >= s.length && gl) throw DALEJ(); throw zle(W.syntax); } return p; };
    const polecenie = () => {
      let cicho = false; for (;;) { biel(); if (s[i] !== '@') break; cicho = true; i++; }
      const rs = s.slice(i), kw = /^(if|for|rem)(?=[\s\/(,;=]|$)/i.exec(rs), l = 0;
      if (rs[0] === '(') { i++; gl++; const e = { typ: 'blok', cialo: lista(), red: [], cicho }; if (i >= s.length) throw DALEJ(); if (s[i] !== ')') throw niespodz(s[i]); i++; gl--; if (!e.cialo.length) throw niespodz(')'); przek(e); return e; }
      if (!kw) return prosty(cicho);
      if (/rem/i.test(kw[0])) { let j = s.indexOf('\n', i); if (j < 0) j = s.length; const raw = s.slice(i, j); i = j; return { raw, red: [], cicho }; }
      const pocz = i; i += kw[0].length;
      if (/if/i.test(kw[0])) {
        const e = { typ: 'if', red: [], cicho, wspolna: 0 }; let t = slowo(); if (/^\/i$/i.test(t)) { e.i = 1; t = slowo(); } if (/^not$/i.test(t)) { e.nie = 1; t = slowo(); } if (!t) throw zle(W.syntax);
        const r = /^(exist|errorlevel|defined)$/i.exec(t); if (r) { e.war = r[1].toLowerCase(); e.a = slowo(); if (!e.a) throw zle(W.syntax); }
        else { e.a = t; biel0(); if (s.startsWith('==', i)) { i += 2; e.war = '=='; } else { const o = slowo(); if (!/^(equ|neq|lss|leq|gtr|geq)$/i.test(o)) throw o || i < s.length ? niespodz(o ? o + /^\S*/.exec(s.slice(i))[0] : s[i]) : zle(W.syntax); e.war = o.toLowerCase(); } e.b = slowo(); if (!e.b) throw i < s.length ? niespodz(s[i]) : zle(W.syntax); }
        e.opis = s.slice(pocz, i).trim(); biel(); const byl = s[i] === '('; const p0 = i; if (byl) { const g = polecenie(), j = i; biel(); if (/^else(?=[\s(]|$)/i.test(s.slice(i))) { i += 4; e.tak = [{ op: '&', potok: [g] }]; e.inaczej = reszta(); return e; } i = p0; void j; } e.tak = reszta(); return e;
      }
      const e = { typ: 'for', red: [], cicho }; biel(); const f = /^\/([a-z])(?=\s)/i.exec(s.slice(i)); if (f) { e.tryb = f[1].toLowerCase(); i += 2; if (!'lf'.includes(e.tryb)) throw { granica: 'for /' + f[1] }; biel(); if (e.tryb === 'f' && s[i] === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw zle(W.syntax); e.opc = s.slice(i + 1, j); i = j + 1; } }
      const v = /^\s*%([a-z#$])(?=\s)/i.exec(s.slice(i)); if (!v) { const t = slowo(); throw t ? niespodz(t) : zle(W.syntax); } i += v[0].length; e.v = v[1]; const inn = slowo(); if (!/^in$/i.test(inn)) throw niespodz(inn || s[i] || 'in'); biel(); if (s[i] !== '(') throw niespodz(slowo() || '('); i++;
      let q = false, t = ''; while (i < s.length && (q || s[i] !== ')')) { if (s[i] === '"') q = !q; t += s[i++]; } if (i >= s.length) throw DALEJ(); i++; e.zb = t.replace(/\n/g, ' ').trim(); const d = slowo(); if (!/^do$/i.test(d)) throw niespodz(d || s[i] || 'do'); e.opis = s.slice(pocz, i).trim(); e.cialo = reszta(); return e;
    };
    const biel0 = () => { while (/[ \t]/.test(s[i] || '')) i++; };
    const prosty = cicho => {
      let raw = '', cud = false; const e = { red: [], cicho };
      while (i < s.length) {
        const z = s[i];
        if (z === '\n') break; if (z === '\r') { i++; continue; }
        if (z === '"') { cud = !cud; raw += z; i++; }
        else if (z === '^' && !cud) { if (i + 1 >= s.length) throw DALEJ(); if (s[i + 1] === '\n') { i += 2; continue; } raw += s[i + 1]; i += 2; }
        else if (!cud && (z === '|' || z === '&' || z === ')' && gl)) break;
        else if (!cud && (z === '<' || z === '>')) { const m = /(^|[\s"])([0-9])$/.exec(raw); let fd = 1; if (m) { if (!'12'.includes(m[2])) throw { granica: m[2] + z }; fd = +m[2]; raw = raw.slice(0, -1); } const r = cel({ fd }); if (r) e.red.push(r); }
        else { raw += z; i++; }
      }
      e.raw = raw; if (!raw.trim() && e.red.length) throw zle(W.syntax); return e;
    };
    const plan = lista(true); biel(); if (i < s.length) { if (s[i] === '\n') { const r = s.slice(i).trim(); if (r) return plan.concat(C.parsuj(r, sh, true)); } else throw niespodz(s[i]); } return plan;
  };

  // Zmienne pętli (%x) i !ZMIENNA! podstawiane są dopiero przy wykonaniu
  const podstaw = (sh, t) => { for (const k in sh.forz) t = t.replace(new RegExp('%(?:~([a-z]*))?' + k.replace('$', '\\$'), 'g'), (x, m) => m === undefined ? sh.forz[k] : C.czesci(sh, sh.forz[k], m)); if (sh.opozn) t = t.replace(/!([^!\s]+)!/g, (x, n) => { const w = C.zmienna(sh, n); return w === null ? '' : w; }); return t; };
  C.podstaw = podstaw;
  // {v: tekst bez cudzysłowów, q: czy był w cudzysłowie, s: czy to przełącznik}
  C.slowa = (raw, wbud) => {
    const w = []; let v = null, q = false, cud = false, s = false; const kon = () => { if (v !== null) w.push({ v, q, s }); v = null; q = s = false; };
    for (const z of raw) {
      if (z === '"') { cud = !cud; if (v === null) v = ''; q = true; }
      else if (!cud && (/\s/.test(z) || wbud && /[,;=]/.test(z))) kon();
      else if (!cud && z === '/' && (wbud || v === null)) { kon(); v = '/'; s = true; }
      else v = (v === null ? '' : v) + z;
    } kon(); return w;
  };
  C.rozwin = (e, sh) => {
    const red = e.red.map(r => r.p === undefined ? r : { ...r, p: podstaw(sh, r.p) }); if (e.typ) return { ...e, red };
    const cale = podstaw(sh, e.raw); let r = cale.replace(/^[\s,;=]+/, ''); const R = rej(sh.m); let name, reszta;
    if (r[0] === '"') { const j = r.indexOf('"', 1); name = r.slice(1, j < 0 ? undefined : j); reszta = j < 0 ? '' : r.slice(j + 1); if (!R[name.toLowerCase()] && !C.znajdz(sh.m, name)) name = '"' + name + '"'; }
    else {
      name = /^[^\s,;=\/"]*/.exec(r)[0]; reszta = r.slice(name.length); if (!name && r) { name = r.split(/\s/)[0]; reszta = r.slice(name.length); }
      if (!R[name.toLowerCase()]) { const m = /^([a-z]+)([.\\:+[].*)$/i.exec(name); if (m && R[m[1].toLowerCase()] && R[m[1].toLowerCase()].wbud && !/^\.(bat|cmd|exe|com)$/i.test(m[2])) { name = m[1]; reszta = m[2] + reszta; } }
    }
    const k = name.toLowerCase().replace(/^(c:)?\\windows\\system32\\/, '').replace(/\.(exe|com)$/, ''), wb = R[k] && R[k].wbud;
    if (cale.includes('*') || cale.includes('?')) { const x = /[^\s"]*[*?][^\s"]*/.exec(cale.replace(/\/\?/g, ''))?.[0]; if (x) sh.ev('wzorzec', { wz: x, n: 1 }); }
    return { name, args: C.slowa(reszta, wb), raw: reszta, red, klucz: k };
  };
  C.bladPlik = (sh, p, b) => { const t = { ENOENT: W.nofile, EISDIR: W.denied, EACCES: W.denied, ENOSPC: W.full, EBADNAME: W.badname }[b] || W.nopath; sh.emit(t + '\n', 'err'); sh.ev('blad', { t }); return true; };

  // ---- pokazywanie poleceń, gdy echo jest włączone
  const spis = e => { const red = e.red.map(r => r.op[0] === '2' || r.op[0] === '1' ? r.op + ' ' : (r.op === '<' ? '0' : r.fd || '1') + r.op + r.p + ' ').join(''), l = p => p.map((x, i) => (i ? (x.op === '&' ? ' & ' : ' ' + x.op + ' ') : '') + x.potok.map(spis).join(' | ')).join('');
    if (e.typ === 'blok') return '(' + (e.cialo.length > 1 ? '\n' + e.cialo.map(x => x.potok.map(spis).join(' | ')).join('\n') + '\n' : l(e.cialo)) + ') ' + red; if (e.typ === 'if') return e.opis + ' ' + l(e.tak) + (e.inaczej ? ' else ' + l(e.inaczej) : ''); if (e.typ === 'for') return e.opis + ' ' + l(e.cialo); return e.raw.trim() + ' ' + red; };
  const pokaz = (sh, p) => { if (!sh.echo) return; const x = p.map((y, i) => { const z = y.potok.filter(e => !e.cicho); return z.length ? (i ? ' ' + y.op + ' ' : '') + z.map(e => podstaw(sh, spis(e))).join(' | ') : ''; }).join(''); if (x.trim()) sh.emit('\n' + F.str(sh.m, sh.m.cwd) + '>' + x + '\n'); };
  C.zlozony = function* (sh, e) {
    const L = p => CT.lista(sh, C, p); if (e.typ === 'blok') return yield* L(e.cialo);
    if (e.typ === 'if') {
      const a = podstaw(sh, e.a), b = e.b && podstaw(sh, e.b); let t;
      if (e.war === 'exist') { const p = a.replace(/"/g, ''); t = CT.jestNul(sh.m, p) || (/[*?]/.test(p) ? CT.zbiorWin({ m: sh.m, get: x => F.get(sh.m, x) }, p, { ukryte: true }).l.length > 0 : !!F.get(sh.m, p).node); }
      else if (e.war === 'errorlevel') t = sh.el >= +a; else if (e.war === 'defined') t = C.zmienna(sh, a) !== null;
      else { let x = a, y = b, n = /^-?\d+$/.test(a) && /^-?\d+$/.test(b); if (n && e.war !== '==') { x = +a; y = +b; } else if (e.i) { x = x.toLowerCase(); y = y.toLowerCase(); } t = { '==': x === y, equ: x === y, neq: x !== y, lss: x < y, leq: x <= y, gtr: x > y, geq: x >= y }[e.war]; }
      if (e.nie) t = !t; sh.ev('warunek', { t }); if (t) return yield* L(e.tak); if (e.inaczej) return yield* L(e.inaczej); sh.kod = 0; return;
    }
    // for
    const zb = podstaw(sh, e.zb), st = sh.forz; let l = [];
    if (e.tryb === 'l') { const [a, k, b] = zb.split(/[\s,]+/).map(Number); if (!(k !== 0)) throw { zaDlugo: 1 }; for (let x = a; k > 0 ? x <= b : x >= b; x += k) { l.push([String(x)]); if (l.length > 60000) break; } }
    else if (e.tryb === 'f') {
      const o = e.opc || '', D = /delims=(.*?)(?=\s+\w+=|$)/i.exec(o), del = D ? D[1] : ' \t', tok = (/tokens=(\S+)/i.exec(o) || [0, '1'])[1], skip = +(/skip=(\d+)/i.exec(o) || [0, 0])[1], bq = /usebackq/i.test(o); let t;
      const c1 = /^'(.*)'$/.exec(zb), c2 = /^`(.*)`$/.exec(zb), c3 = /^"(.*)"$/.exec(zb), k = bq ? c2 : c1, tx = bq ? c1 : c3;
      if (k) { const plan = C.parsuj(k[1], sh, true), m = sh.m, ec = sh.echo; sh.echo = false; t = yield* CT.przechwyc(sh, () => L(plan)); sh.echo = ec; sh.m = { ...sh.m, cwd: m.cwd, env: m.env }; } else if (tx) t = tx[1];
      else { t = ''; for (const p of bq && c3 ? [c3[1]] : zb.split(/\s+/)) { const r = new CT.Kontekst(sh, 'for', []).read(p); if (r.err) { sh.emit('The system cannot find the file ' + p + '.\n', 'err'); sh.kod = 1; return; } t += r.c; } }
      const nr = []; let gw = false; for (const x of tok.split(',')) { const r = /^(\d+)(?:-(\d+))?(\*)?$/.exec(x); if (x === '*') gw = true; else if (r) { for (let q = +r[1]; q <= +(r[2] || r[1]); q++) nr.push(q); if (r[3]) gw = true; } }
      for (const w of CT.linie(t).slice(skip)) { if (!w.trim() || w[0] === ';') continue; const cz = []; let i = 0; const max = Math.max(0, ...nr); while (i < w.length) { while (i < w.length && del.includes(w[i])) i++; if (i >= w.length) break; if (gw && cz.length === max) { cz.push(w.slice(i)); break; } let j = i; while (j < w.length && !del.includes(w[j])) j++; cz.push(w.slice(i, j)); i = j; } const q = nr.map(n => cz[n - 1] || ''); if (gw) q.push(cz[max] || ''); if (q[0]) l.push(q); }
    } else for (const x of C.slowa(zb, true)) { const p = x.v; if (/[*?]/.test(p) && !x.s) { const z = CT.zbiorWin({ m: sh.m, get: y => F.get(sh.m, y) }, p); for (const y of z.l) if (!y.d) l.push([z.pre + y.n]); } else l.push([x.q ? '"' + p + '"' : p]); }
    sh.ev('petla', { n: l.length }); sh.kod = 0; try { for (const w of l) { sh.forz = { ...st }; w.forEach((x, i) => { sh.forz[String.fromCharCode(e.v.charCodeAt(0) + i)] = x; }); pokaz(sh, e.cialo); yield* L(e.cialo); } } finally { sh.forz = st; }
  };

  // ---- pliki .bat
  C.bat = function* (sh, tresc, nazwa, args, seg, wolane) {
    if ((sh.gl = (sh.gl || 0) + 1) > 30) { sh.gl--; throw { zaDlugo: 1 }; } sh.ev('skrypt', { n: nazwa }); const T = tresc.replace(/\r/g, '').split('\n'), z = { par: sh.par, forz: sh.forz, opozn: sh.opozn, echo: sh.echo, bat: sh.bat }, zakres = []; sh.forz = {}; if (!z.bat) sh.echo = true;
    const et = n => T.findIndex(x => { const m = /^\s*:\s*([^\s:]+)/.exec(x); return m && m[1].toLowerCase() === n.toLowerCase(); });
    const biegnij = function* (od, par) {
      const p0 = sh.par, b0 = sh.bat; sh.par = par; sh.bat = { biegnij, et, zakres }; let i = od;
      try {
        while (i < T.length) {
          let l = T[i++]; if (/^\s*(:|$)/.test(l)) continue; let plan;
          try { for (;;) { try { plan = C.parsuj(C.procenty(sh, l, true), sh, true); break; } catch (e) { if (e && e.niepelne && i < T.length) { l += '\n' + T[i++]; continue; } throw e; } } }
          catch (e) { if (e && e.granica) { CT.bladSkladni(sh, e); continue; } if (sh.echo && !/^\s*@/.test(l)) sh.emit('\n' + F.str(sh.m, sh.m.cwd) + '>' + l + '\n'); if (!e.niepelne) CT.bladSkladni(sh, e); throw { exitb: 255 }; }
          try { pokaz(sh, plan); yield* CT.lista(sh, C, plan); }
          catch (e) { if (!e || e.goto === undefined) throw e; if (/^:?eof$/i.test(e.goto)) return; const j = et(e.goto.replace(/^:/, '')); if (j < 0) { sh.emit('The system cannot find the batch label specified - ' + e.goto.replace(/^:/, '') + '\n', 'err'); sh.ev('blad', { t: 'cannot find the batch label' }); throw { exitb: 1 }; } i = j + 1; }
        }
      } catch (e) { if (!e || e.exitb === undefined) throw e; if (e.exitb !== null) sh.kod = sh.el = e.exitb; } finally { sh.par = p0; sh.bat = b0; }
    };
    try { yield* biegnij(0, { n: nazwa, a: args, plik: seg }); } finally { sh.gl--; while (zakres.length) sh.m = { ...sh.m, env: zakres.pop() }; Object.assign(sh, { forz: z.forz, opozn: z.opozn, echo: z.echo }); }
    if (z.bat && !wolane) throw { koniecBat: 1 };
  };
  const argi = raw => (raw.match(/(?:"[^"]*"?|[^\s,;="])+/g) || []); C.argi = argi;
  // Szuka programu: bieżący katalog, potem PATH; bez rozszerzenia próbuje .com .exe .bat .cmd
  C.znajdz = (m, n) => {
    n = n.replace(/^"|"$/g, ''); if (/[<>|?*]/.test(n) || !n) return null; const roz = /\.(com|exe|bat|cmd)$/i.test(n) ? [''] : ['.com', '.exe', '.bat', '.cmd'], sc = C.zmienna({ m }, 'PATH') || '', kat = /[\\/:]/.test(n) ? [''] : ['.\\', ...sc.split(';').filter(Boolean).map(k => k.replace(/"/g, '').replace(/\\?$/, '\\'))];
    for (const k of kat) for (const x of roz) { const r = F.get(m, k + n + x); if (r.node && !r.node.d) return r; } return null;
  };
  C.plik = function* (c, r, wolane) {
    const o = r.seg[r.seg.length - 1], b = o.toLowerCase().replace(/\.(exe|com)$/, ''), R = rej(c.m); if (/\.(bat|cmd)$/i.test(o)) { if (c.wlasne !== null) c.sh.we = { t: c.wlasne, i: 0 }; yield* C.bat(c.sh, r.node.c, c.name, argi(c.raw), r.seg, wolane); c.bezEl = 1; return c.sh.kod; }
    if (R[b] && !R[b].wbud) { c.name = b; c.kanon = R[b].nazwa; if (c.args.some(a => a.s && a.v === '/?')) { c.out(CT.pomoc(c.m.os, R[b].nazwa, c.env.lang, '', c.tty ? c.env.cols : 0)); return 0; } return yield* R[b].fn(c); }
    c.limit('program', o); c.sym('„' + o + '” to plik na niby, nic się nie uruchomi.', '“' + o + '” is a pretend file, nothing will start.'); return 0;
  };
  C.wykonaj = function* (c, wolane) {
    const R = rej(c.m), n = c.e.klucz;
    if (/^[a-z]:$/i.test(c.name)) { if (c.name.toUpperCase() !== 'C:') return c.err(W.nodrive); return 0; }
    const k = R[n]; if (k && k.wbud) { c.name = n; c.kanon = k.nazwa; if (c.args.some(a => a.s && a.v === '/?') && n !== 'echo') { c.out(CT.pomoc(c.m.os, k.nazwa, c.env.lang, '', c.tty ? c.env.cols : 0)); return 0; } if (k.bezEl) c.bezEl = 1; return yield* k.fn(c); }
    const r = C.znajdz(c.m, c.name); if (r) return yield* C.plik(c, r, wolane);
    c.sh.ev(k ? 'zlaSciezka' : 'nieznana', { name: c.name.toLowerCase() }); c.err("'" + c.name + "' is not recognized as an internal or external command,\noperable program or batch file."); return k ? 1 : 9009;
  };
})(globalThis.CT);
