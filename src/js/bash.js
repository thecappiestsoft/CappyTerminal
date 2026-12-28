/* CappyTerminal – lexer, parser i rozwijanie słów w stylu bash, razem z if, for, while i uruchamianiem skryptów. */
(function (CT) {
  'use strict';
  const F = CT.FS, B = CT.bash = { nazwa: 'bash', dalej: '> ' };
  const zle = (z, l) => ({ skladnia: ["bash: syntax error near unexpected token `" + (z === '\n' ? 'newline' : z) + "'"], l });
  const brak = q => ({ niepelne: 1, skladnia: ['bash: unexpected EOF while looking for matching `' + q + "'"] }), KONIEC = () => ({ niepelne: 1, skladnia: ['bash: syntax error: unexpected end of file'] });
  // indeks za nawiasem zamykającym; i wskazuje pierwszy znak po otwierającym
  function doNawiasu(s, i) { let g = 1; for (; i < s.length; i++) { const z = s[i]; if (z === '\\') i++; else if (z === "'") { i = s.indexOf("'", i + 1); if (i < 0) throw brak("'"); } else if (z === '"') { for (i++; i < s.length && s[i] !== '"'; i++) if (s[i] === '\\') i++; if (i >= s.length) throw brak('"'); } else if (z === '(') g++; else if (z === ')' && !--g) return i + 1; } throw brak(')'); }
  // słowo: lista części {t: tekst, q: w cudzysłowie} | {v: zmienna, dom} | {ar: działanie} | {cmd: polecenie}
  function lexer(s, l0) {
    const T = []; let i = 0, sl = null, l = l0 || 1, zap = [];
    const cz = (t, q) => { sl = sl || []; const o = sl[sl.length - 1]; if (o && o.t !== undefined && o.q === q) o.t += t; else sl.push({ t, q }); };
    const koniec = () => { if (sl) { T.push({ slowo: sl, l }); sl = null; } };
    const dolar = q => {
      sl = sl || []; const r = s.slice(i);
      if (r.startsWith('$((')) { const j = doNawiasu(s, i + 2); if (s[j - 2] === ')') { sl.push({ ar: s.slice(i + 3, j - 2), q }); i = j; return; } }
      if (r.startsWith('$(')) { const j = doNawiasu(s, i + 2); sl.push({ cmd: s.slice(i + 2, j - 1), q }); i = j; return; }
      const w = /^\$(?:\{([A-Za-z_]\w*|[0-9?#@*$!])\}|\{([A-Za-z_]\w*|[0-9]):?-([^{}]*)\}|\{#([A-Za-z_]\w*)\}|([A-Za-z_]\w*|[0-9?#@*$!]))/.exec(r);
      if (!w) { if (r.startsWith('${')) throw { granica: r.slice(0, (r.indexOf('}') + 1) || undefined) }; cz('$', q); i++; return; }
      if (w[4]) sl.push({ v: w[4], dl: 1, q }); else sl.push({ v: w[1] || w[2] || w[5], q, ...(w[3] !== undefined ? { dom: w[3] } : {}) }); i += w[0].length;
    };
    const grawis = q => { const j = s.indexOf('`', i + 1); if (j < 0) throw brak('`'); sl = sl || []; sl.push({ cmd: s.slice(i + 1, j), q }); i = j + 1; };
    const wCudz = kon => { for (;;) { if (i >= s.length) { if (kon) throw brak('"'); return; } if (kon && s[i] === '"') { i++; return; } if (s[i] === '$') { dolar(true); continue; } if (s[i] === '`') { grawis(true); continue; } if (s[i] === '\\' && (kon ? '"\\$`' : '\\$`').includes(s[i + 1] || ' ')) i++; if (s[i] === '\n') l++; cz(s[i], true); i++; } };
    while (i < s.length) {
      const z = s[i];
      if (z === ' ' || z === '\t' || z === '\r') { koniec(); i++; }
      else if (z === '\n') {
        koniec(); T.push({ op: '\n', l }); i++; l++;
        for (const h of zap) { // treść po <<KONIEC
          const w = []; for (;;) { if (i >= s.length) throw { niepelne: 1, skladnia: ['bash: warning: here-document delimited by end-of-file (wanted `' + h.kon + "')"] }; let j = s.indexOf('\n', i); if (j < 0) j = s.length; const x = s.slice(i, j); i = j + 1; l++; if (x === h.kon) break; w.push(x + '\n'); }
          if (h.q) h.tok.slowo = [{ t: w.join(''), q: true }]; else { const s0 = s, i0 = i, l1 = l; s = w.join(''); i = 0; sl = []; wCudz(false); h.tok.slowo = sl; sl = null; s = s0; i = i0; l = l1; }
        } zap = [];
      }
      else if (z === '#' && !sl) { while (i < s.length && s[i] !== '\n') i++; }
      else if (z === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw brak("'"); sl = sl || []; const t = s.slice(i + 1, j); l += t.split('\n').length - 1; sl.push({ t, q: true }); i = j + 1; }
      else if (z === '"') { i++; sl = sl || []; sl.push({ t: '', q: true }); wCudz(true); }
      else if (z === '\\') { if (i + 1 >= s.length) throw KONIEC(); if (s[i + 1] === '\n') { i += 2; l++; continue; } cz(s[i + 1], true); i += 2; }
      else if (z === '$') dolar(false);
      else if (z === '`') grawis(false);
      else if ('|&;<>()'.includes(z)) {
        const cyfra = sl && sl.length === 1 && sl[0].t && !sl[0].q && /^\d$/.test(sl[0].t) && '<>'.includes(z) ? sl[0].t : null;
        const o = /^(\|\||&&|>>|<<<|<<-|<<|;;|&>|>&|>\||<\(|[|&;<>()])/.exec(s.slice(i))[0];
        if (cyfra && !'12'.includes(cyfra)) throw { granica: cyfra + o }; if (cyfra) sl = null; koniec();
        if (o === '>&') { const c = /^>&([12])(?![\w.\/])/.exec(s.slice(i)); if (!c) throw { granica: '>&' }; const f = cyfra || '1'; i += 3; if (f !== c[1]) T.push({ op: f + '>&' + c[1], l }); continue; }
        if (['>|', '<(', '<<-', ';;'].includes(o) || o === '&' && T.length && T[T.length - 1].slowo) throw { granica: o };
        const tok = { op: o === '&>' ? '>' : o, l, ...(o === '&>' ? { fd: 3 } : cyfra === '2' ? { fd: 2 } : {}) }; T.push(tok); i += o.length;
        if (o === '<<') { const w = /^[ \t]*(?:'([^'\n]+)'|"([^"\n]+)"|([\w.-]+))/.exec(s.slice(i)); if (!w) throw zle('newline', l); i += w[0].length; zap.push({ kon: w[1] || w[2] || w[3], q: !w[3], tok }); }
      } else { cz(z, false); i++; }
    }
    koniec(); if (zap.length) throw { niepelne: 1, skladnia: ['bash: warning: here-document delimited by end-of-file (wanted `' + zap[0].kon + "')"] }; return T;
  }
  B.parsuj = (s, sh, l0) => {
    const T = lexer(s, l0); let i = 0; const sl = () => { const t = T[i]; return t && t.slowo && t.slowo.length === 1 && t.slowo[0].t !== undefined && !t.slowo[0].q ? t.slowo[0].t : null; }, op = () => T[i] && T[i].op, nl = () => { while (op() === '\n') i++; };
    const ZAMYKA = ['then', 'else', 'elif', 'fi', 'do', 'done', 'esac', '}'];
    const pierwszy = {}; let gotowe = null;
    const lista = g => {
      const plan = []; if (g === pierwszy) gotowe = plan; let o = ';'; nl();
      for (;;) {
        if (i >= T.length || op() === ')' || ZAMYKA.includes(sl())) break; let neg = false; if (sl() === '!') { neg = true; i++; }
        const pot = [polecenie()]; while (op() === '|') { i++; nl(); if (i >= T.length) throw KONIEC(); pot.push(polecenie()); } plan.push({ op: o, potok: pot, neg }); const x = op();
        if (x === ';' || x === '\n' || x === '&') { if (x === '&') throw { granica: '&' }; i++; const byl = x; nl(); if (byl === ';' && op() === ';') throw zle(';;', T[i].l); o = ';'; }
        else if (x === '&&' || x === '||') { i++; nl(); if (i >= T.length) throw KONIEC(); o = x; if (ZAMYKA.includes(sl())) throw zle(sl(), T[i].l); } else break;
      }
      return plan;
    };
    const chce = w => { if (i >= T.length) throw KONIEC(); if (sl() !== w) throw zle(sl() || (T[i].slowo ? T[i].slowo.map(c => c.t || '$' + (c.v || '')).join('') : op()), T[i].l); i++; };
    const niepusta = kon => { const p = lista(); if (!p.length) { if (i >= T.length) throw KONIEC(); throw zle(sl() || op() || kon, T[i].l); } return p; };
    const przek = e => { for (;;) { const t = T[i]; if (!t || !t.op) return; if (/^\d>&\d$/.test(t.op)) { e.red.push({ op: t.op }); i++; continue; } if (t.op === '<<') { e.red.push({ op: '<', heredoc: t.slowo }); i++; continue; } if (!['>', '>>', '<', '<<<'].includes(t.op)) return; const n = T[i + 1]; if (!n) throw zle('newline', t.l); if (n.op) throw zle(n.op, t.l); e.red.push(t.op === '<<<' ? { op: '<', heredoc: n.slowo, nl: 1 } : { op: t.op, w: n.slowo, fd: t.fd }); i += 2; } };
    const polecenie = () => {
      const l = T[i].l, w = sl();
      if (w === 'if') {
        const e = { typ: 'if', l, gal: [], inaczej: null, red: [] }; i++;
        for (;;) { const war = niepusta('then'); chce('then'); const cialo = niepusta('fi'); e.gal.push({ war, cialo }); if (sl() === 'elif') { i++; continue; } if (sl() === 'else') { i++; e.inaczej = niepusta('fi'); } chce('fi'); break; } przek(e); return e;
      }
      if (w === 'while' || w === 'until') { const e = { typ: 'while', l, until: w === 'until', red: [] }; i++; e.war = niepusta('do'); chce('do'); e.cialo = niepusta('done'); chce('done'); przek(e); return e; }
      if (w === 'for') {
        const e = { typ: 'for', l, red: [], sl: null }; i++; if (i >= T.length) throw KONIEC(); if (op() === '(') throw { granica: 'for ((…))' }; const v = sl(); if (!v || !/^[A-Za-z_]\w*$/.test(v)) { if (op()) throw zle(op(), l); throw { skladnia: ["bash: `" + T[i].slowo.map(c => c.t !== undefined ? c.t : '$' + c.v).join('') + "': not a valid identifier"], l }; } e.v = v; i++; nl();
        if (sl() === 'in') { i++; e.sl = []; while (T[i] && T[i].slowo) e.sl.push(T[i++].slowo); if (op() && op() !== ';' && op() !== '\n') throw zle(op(), l); } if (op() === ';') i++; nl(); chce('do'); e.cialo = niepusta('done'); chce('done'); przek(e); return e;
      }
      if (w === '{') { i++; const e = { typ: 'grupa', l, cialo: niepusta('}'), red: [], wspolna: 1 }; chce('}'); przek(e); return e; }
      if (op() === '(') { if (T[i + 1] && T[i + 1].op === '(') throw { granica: '((…))' }; i++; const e = { typ: 'grupa', pod: 1, l, cialo: niepusta(')'), red: [] }; if (i >= T.length) throw KONIEC(); if (op() !== ')') throw zle(sl() || op(), T[i].l); i++; przek(e); return e; }
      if (w === 'case' || w === 'function' || w === 'select') throw { granica: w }; if (ZAMYKA.includes(w)) throw zle(w, l);
      const e = { l, sl: [], przyp: [], red: [] };
      for (;;) {
        const n0 = e.red.length; przek(e); if (e.red.length > n0) continue; const t = T[i]; if (!t || !t.slowo) break;
        const p = !e.sl.length && t.slowo[0].t !== undefined && !t.slowo[0].q && /^([A-Za-z_]\w*)=/.exec(t.slowo[0].t); if (p) { const c = [{ t: t.slowo[0].t.slice(p[0].length), q: false }, ...t.slowo.slice(1)]; e.przyp.push({ n: p[1], w: c }); } else e.sl.push(t.slowo); i++;
      }
      if (!e.sl.length && !e.przyp.length && !e.red.length) throw zle(op() || 'newline', l); if (op() === '(') throw { granica: T[i + 1] && T[i + 1].op === ')' ? (sl() || 'f') + '()' : '( … )' }; return e;
    };
    let plan; try { plan = lista(pierwszy); if (i < T.length) throw zle(sl() || op(), T[i].l); } catch (e) { if (e) e.plan = gotowe; throw e; } return plan;
  };

  // ---- zmienne: m.env (eksportowane) i m.zm (tylko w tej powłoce)
  const ma = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const wart = (sh, v) => { const p = sh.par; if (v === '?') return String(sh.kod); if (v === '#') return String(p.a.length); if (v === '@' || v === '*') return p.a.join(' '); if (v === '0') return p.n; if (v === '$') return String(sh.m.pid || 1204); if (v === '!') return ''; if (/^\d$/.test(v)) return p.a[v - 1] !== undefined ? p.a[v - 1] : ''; if (v === 'PWD') return F.str(sh.m, sh.m.cwd); if (v === 'OLDPWD') return sh.m.prev ? F.str(sh.m, sh.m.prev) : ''; if (v === 'RANDOM') return String((sh.env.los ? sh.env.los() : Math.random()) * 32768 | 0); return ma(sh.m.zm, v) ? sh.m.zm[v] : ma(sh.m.env, v) ? sh.m.env[v] : ''; };
  B.wart = wart; B.ustaw = (sh, n, w) => { const m = sh.m; sh.m = ma(m.env, n) ? { ...m, env: { ...m.env, [n]: w } } : { ...m, zm: { ...(m.zm || {}), [n]: w } }; sh.ev('zmienna', { n, w }); };
  function dzialanie(sh, t) {
    try { return CT.licz(t, n => { const w = wart(sh, n); return /^-?\d+$/.test(w) ? +w : 0; }, (n, v) => B.ustaw(sh, n, String(v))); }
    catch (e) { if (!e || !e.dzialanie) throw e; const p = 'bash: ' + t.trim() + ': '; const x = p + (e.dzialanie === 'zero' ? 'division by 0 (error token is "' + t.trim().split(/[\/%]/).pop().trim() + '")' : 'syntax error: operand expected (error token is "' + t.trim().slice(-1) + '")'); throw { ucieczka: x }; }
  }
  function* tekst(sh, c) {
    if (c.t !== undefined) return c.t; if (c.ar !== undefined) { const czesci = lexer('"' + c.ar.replace(/["\\]/g, '\\$&') + '"')[0].slowo; let t = ''; for (const x of czesci) t += yield* tekst(sh, x); return String(dzialanie(sh, t)); }
    if (c.cmd !== undefined) {
      const m = sh.m; let t = '', plan; try { plan = B.parsuj(c.cmd, sh, sh.linia); } catch (e) { CT.bladSkladni(sh, e); return ''; }
      try { t = yield* CT.przechwyc(sh, () => CT.lista(sh, B, plan)); } catch (e) { if (e && e.wyjscie !== undefined) sh.kod = e.wyjscie; else throw e; } sh.m = { ...sh.m, cwd: m.cwd, env: m.env, zm: m.zm }; sh.podst = 1; return t.replace(/\n+$/, '');
    }
    const w = wart(sh, c.v); if (c.dl) return String([...w].length); return w === '' && c.dom !== undefined ? c.dom : w;
  }
  // jedno słowo → lista argumentów (zmienne dzielą się na spacjach, potem wzorce)
  function* slowo(sh, cz, bezPodzialu) {
    const pola = [[]]; let jest = cz.some(c => c.q && c.v !== '@');
    for (let nr = 0; nr < cz.length; nr++) {
      const c = cz[nr];
      if (c.t === undefined) {
        if (c.v === '@' && c.q && !bezPodzialu) { sh.par.a.forEach((x, i) => { if (i) pola.push([]); pola[pola.length - 1].push({ t: x, q: true }); }); if (sh.par.a.length) jest = true; continue; }
        const w = yield* tekst(sh, c); if (c.q || bezPodzialu) { pola[pola.length - 1].push({ t: w, q: true }); continue; }
        w.split(/[ \t\n]+/).forEach((x, i) => { if (i) pola.push([]); if (x) pola[pola.length - 1].push({ t: x, q: false }); }); continue;
      }
      let t = c.t; if (!nr && !c.q && /^~(\/|$)/.test(t) && (t.length > 1 || cz.length === 1)) { pola[0].push({ t: F.str(sh.m, sh.m.home), q: true }); t = t.slice(1); }
      pola[pola.length - 1].push({ t, q: c.q });
    }
    const w = [];
    for (const p of pola) {
      const s = p.map(c => c.t).join(''); if (!s && !jest) continue;
      if (!bezPodzialu && p.some(c => !c.q && /[*?]|\[.*\]/.test(c.t))) {
        const wz = p.map(c => c.q ? c.t.replace(/[*?[\]\\]/g, '\\$&') : c.t).join(''), l = B.wzorzec(sh.m, wz); sh.ev('wzorzec', { wz: s, n: l.length }); if (l.length) { w.push(...l); continue; }
      }
      const kl = !bezPodzialu && p.length === 1 && !p[0].q && klamry(s); if (kl) w.push(...kl); else w.push(s);
    }
    return w;
  }
  // {1..5} i {a,b,c}
  const klamry = s => { const m = /^([^{}]*)\{([^{}]+)\}([^{}]*)$/.exec(s); if (!m) return null; const r = /^(-?\d+)\.\.(-?\d+)$/.exec(m[2]); let l; if (r) { l = []; const a = +r[1], b = +r[2]; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) { l.push(String(i)); if (l.length > 5000) break; } } else if (m[2].includes(',')) l = m[2].split(','); else return null; return l.map(x => m[1] + x + m[3]); };
  B.wzorzec = (m, wz) => {
    const czesci = wz.split('/'); let stan = [{ s: '', seg: wz[0] === '/' ? [] : m.cwd }]; if (wz[0] === '/') { stan[0].s = '/'; czesci.shift(); }
    czesci.forEach((c, i) => {
      const ost = i === czesci.length - 1, nast = [];
      for (const x of stan) {
        const kat = F.walk(m, x.seg).node; if (!kat || !kat.d) continue;
        if (!c) { nast.push({ s: x.s, seg: x.seg }); continue; }
        const dod = n => nast.push({ s: x.s + n + (ost ? '' : '/'), seg: n === '.' ? x.seg : n === '..' ? x.seg.slice(0, -1) : x.seg.concat(n) });
        if (!/(^|[^\\])[*?[]/.test(c)) { const n = c.replace(/\\(.)/g, '$1'); if (n === '.' || n === '..' || F.child(m, kat, n)) dod(n); continue; }
        if (!F.wolno(m, x.seg, kat, 4)) continue; const re = F.glob(c); for (const k of F.sort(m, kat.k)) if (re.test(k.n) && (k.n[0] !== '.' || c[0] === '.')) dod(k.n);
      }
      stan = nast;
    });
    return stan.map(x => x.s);
  };
  B.rozwin = function* (e, sh) {
    const red = [];
    try {
      const a = []; sh.podst = 0; const k0 = sh.kod; if (!e.typ) for (const w of e.sl) a.push(...yield* slowo(sh, w)); const kodPodst = sh.podst ? sh.kod : 0; if (!sh.podst) sh.kod = k0;
      for (const r of e.red) { if (r.heredoc) { let t = ''; for (const c of r.heredoc) t += yield* tekst(sh, c); red.push({ op: '<', tekst: t + (r.nl ? '\n' : '') }); continue; } if (!r.w) { red.push(r); continue; } const l = yield* slowo(sh, r.w); red.push(l.length === 1 ? { op: r.op, p: l[0], fd: r.fd } : { op: r.op, zly: 'bash: ' + r.w.map(c => c.v ? '$' + c.v : c.t).join('') + ': ambiguous redirect' }); }
      if (e.typ) return { ...e, red };
      const x = { name: a[0], args: a.slice(1), red, l: e.l };
      if (e.przyp.length) {
        const daj = function* () { const w = []; sh.podst = 0; for (const p of e.przyp) w.push([p.n, (yield* slowo(sh, p.w, true)).join('')]); return w; };
        if (x.name === undefined) x.pusty = function* () { for (const p of e.przyp) { sh.podst = 0; B.ustaw(sh, p.n, (yield* slowo(sh, p.w, true)).join('')); } if (!sh.podst) sh.kod = 0; };
        else { const env0 = sh.m.env, w = yield* daj(); sh.m = { ...sh.m, env: { ...env0, ...Object.fromEntries(w) } }; x.po = () => { sh.m = { ...sh.m, env: env0 }; }; }
      } else x.kod = kodPodst; return x;
    } catch (u) { if (!u || !u.ucieczka) throw u; return { name: undefined, args: [], red: [{ op: '>', zly: u.ucieczka }] }; }
  };
  B.zlozony = function* (sh, e) {
    const L = p => CT.lista(sh, B, p);
    if (e.typ === 'grupa') { const m = sh.m; try { yield* L(e.cialo); } catch (x) { if (!e.pod || !x || x.wyjscie === undefined) throw x; sh.kod = x.wyjscie; } if (e.pod) sh.m = { ...sh.m, cwd: m.cwd, env: m.env, zm: m.zm }; return; }
    if (e.typ === 'if') { for (const g of e.gal) { yield* L(g.war); if (sh.kod === 0) return yield* L(g.cialo); } if (e.inaczej) yield* L(e.inaczej); else sh.kod = 0; return; }
    let k = 0, n = 0; const cialo = function* () { n++; try { yield* L(e.cialo); k = sh.kod; } catch (x) { if (!x || !x.petla) throw x; if (x.ile > 1) throw { ...x, ile: x.ile - 1 }; k = 0; if (x.petla === 'break') return false; } return true; };
    if (e.typ === 'for') { const l = []; if (e.sl) for (const w of e.sl) l.push(...yield* slowo(sh, w)); else l.push(...sh.par.a); sh.ev('petla', { n: l.length }); for (const x of l) { B.ustaw(sh, e.v, x); if (!(yield* cialo())) break; } }
    else { sh.ev('petla', {}); for (;;) { yield* L(e.war); if ((sh.kod === 0) === e.until) break; if (!(yield* cialo())) break; } }
    sh.kod = k;
  };
  const OPIS = { ENOENT: 'No such file or directory', ENOPATH: 'No such file or directory', ENOTDIR: 'Not a directory', EISDIR: 'Is a directory', ENOSPC: 'No space left on device', EACCES: 'Permission denied', ELOOP: 'Too many levels of symbolic links' };
  CT.OPIS = OPIS;
  B.bladPlik = (sh, p, b) => { const t = 'bash: ' + p + ': ' + OPIS[b]; sh.emit(t + '\n', 'err'); sh.ev('blad', { t }); return true; };

  // Skrypt: osobna powłoka (bash plik, ./plik) albo ta sama (source)
  B.skrypt = function* (c, tresc, nazwa, args, wTej) {
    const sh = c.sh, z = { m: sh.m, par: sh.par, skrypt: sh.skrypt, linia: sh.linia, we: sh.we }; if ((sh.gl = (sh.gl || 0) + 1) > 30) { sh.gl--; throw { zaDlugo: 1 }; }
    sh.ev('skrypt', { n: nazwa }); if (!wTej) sh.m = { ...sh.m, zm: {} }; if (!wTej || args.length) sh.par = { n: wTej ? sh.par.n : nazwa, a: args }; sh.skrypt = nazwa; sh.linia = 1; sh.kod = 0; if (c.wlasne !== null) sh.we = { t: c.wlasne, i: 0 };
    try { let plan; try { plan = B.parsuj(tresc, sh); } catch (e) { if (e && e.niepelne) e.l = tresc.replace(/\n$/, '').split('\n').length + 1; if (e && e.plan) { yield* CT.lista(sh, B, e.plan); } CT.bladSkladni(sh, e); return sh.kod; } yield* CT.lista(sh, B, plan); }
    catch (e) { if (e && e.wyjscie !== undefined && !wTej) sh.kod = e.wyjscie; else if (e && e.wroc !== undefined) sh.kod = e.wroc; else throw e; }
    finally { sh.gl--; sh.par = z.par; sh.skrypt = z.skrypt; sh.linia = z.linia; sh.we = z.we; if (!wTej) sh.m = { ...sh.m, cwd: z.m.cwd, prev: z.m.prev, env: z.m.env, zm: z.m.zm }; }
    return sh.kod;
  };
  const bin = c => c.v && !c.c.startsWith('#!');
  B.plik = function* (c, r, pokaz) { // uruchamia plik z dysku: program z rejestru albo skrypt
    const o = r.seg[r.seg.length - 1], R = CT.REJ.linux; if (!F.wolno(c.m, r.seg, r.node, 1)) { c.err('bash: ' + pokaz + ': Permission denied'); return 126; }
    if (R[o] && !R[o].wbud && !r.node.c) { c.name = o; c.kanon = R[o].nazwa; return yield* R[o].fn(c); }
    if (bin(r.node)) { c.err('bash: ' + pokaz + ': cannot execute binary file: Exec format error'); return 126; } if (!F.wolno(c.m, r.seg, r.node, 4)) { c.err('bash: ' + pokaz + ': Permission denied'); return 126; }
    const sb = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(r.node.c); if (sb) { const p = sb[1].endsWith('/env') ? '/usr/bin/' + sb[2] : sb[1]; if (/python|perl|node|ruby/.test(p)) { c.limit('skladnia', sb[0]); c.err('bash: ' + pokaz + ': ' + p + ': bad interpreter: No such file or directory'); return 126; } if (!/\/(ba|da)?sh$/.test(p)) { c.err('bash: ' + pokaz + ': ' + p + ': bad interpreter: No such file or directory'); return 126; } }
    return yield* B.skrypt(c, r.node.c, pokaz, c.args);
  };
  B.znajdz = (m, n) => { for (const k of (ma(m.zm, 'PATH') ? m.zm.PATH : m.env.PATH || '').split(':')) { const r = F.get(m, (k || '.').replace(/\/$/, '') + '/' + n); if (r.node && !r.node.d && F.wolno(m, r.seg, r.node, 1)) return r; } return null; };
  B.wykonaj = function* (c) {
    const n = c.name, R = CT.REJ.linux;
    if (n.includes('/')) { const r = c.get(n); if (!r.node) { c.err('bash: ' + n + ': ' + OPIS[r.err]); return r.err === 'EACCES' ? 126 : 127; } if (r.node.d) { c.err('bash: ' + n + ': Is a directory'); return 126; } return yield* B.plik(c, r, n); }
    if (R[n] && R[n].wbud) { c.kanon = R[n].nazwa; return yield* R[n].fn(c); }
    const r = B.znajdz(c.m, n); if (r) return yield* B.plik(c, r, F.str(c.m, r.seg));
    if (R[n] && !F.walk(c.m, ['usr', 'bin', n]).node) { c.err('bash: /usr/bin/' + n + ': No such file or directory'); return 127; }
    c.err('bash: ' + n + ': command not found'); c.sh.ev(R[n] ? 'zlaSciezka' : 'nieznana', { name: n }); return 127;
  };
})(globalThis.CT);
