/* CappyTerminal – wykonawca: potoki, przekierowania, && || ; bloki i wspólny kontekst komend.
   Komenda to generator (c) → kod wyjścia. Gdy potrzebuje człowieka, robi yield {k: 'line' | 'stdin' | 'pager' | 'edit' | 'key' | 'sleep'}.
   {k: 'oddech'} pojawia się w długich pętlach: odpowiedź 'stop' przerywa jak Ctrl+C. */
(function (CT) {
  'use strict';
  const F = CT.FS, REJ = CT.REJ = { linux: Object.create(null), windows: Object.create(null), dos: Object.create(null) };
  CT.def = (os, nazwy, opis, fn) => { for (const n of nazwy.split(' ')) REJ[os][n] = { nazwa: nazwy.split(' ')[0], fn, ...opis }; };
  CT.linie = s => { if (!s) return []; const l = s.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; };

  class Kontekst {
    constructor(sh, name, args, extra) { Object.assign(this, { sh, name, args, wlasne: null, tty: true }, extra); }
    get m() { return this.sh.m; } set m(v) { this.sh.m = v; }
    get env() { return this.sh.env; }
    // wejście: własne (potok, <) albo wspólne dla całej pętli
    get stdin() { return this.wlasne !== null ? this.wlasne : this.sh.we ? this.sh.we.t.slice(this.sh.we.i) : null; }
    out(t, cls) { this.sh.emit(t, cls); }
    ln(t, cls) { this.out((t === undefined ? '' : t) + '\n', cls); }
    err(t) { this.sh.emit(t + '\n', 'err'); this.sh.ev('blad', { t }); return 1; }
    sym(pl, en) { this.sh.emit('[CappyTerminal] ' + CT.L(this.env.lang, pl, en) + '\n', 'sym'); return 1; }
    limit(rodzaj, co) { this.sh.ev('granica', { rodzaj, co, cmd: this.name }); }
    get(p) { return F.get(this.m, p); }
    lget(p) { return F.lget(this.m, p); }
    put(seg, node) { this.m = F.put(this.m, seg, node, this.env.now()); }
    read(p) { // {c} albo {err}
      if (CT.jestNul(this.m, p)) return { c: '' };
      const r = this.get(p); if (!r.node) return { err: r.err }; if (r.node.d) return { err: 'EISDIR' }; if (!F.wolno(this.m, r.seg, r.node, 4)) return { err: 'EACCES' };
      if (r.node.a || r.node.s) this.sh.ev('archiwum', { p }); else if (r.node.v) this.sh.ev('wielki', { p }); return { c: r.node.c, node: r.node, seg: r.seg };
    }
    write(p, tekst, dopisz) { return CT.zapisz(this.sh, p, tekst, dopisz); }
    *wejscie() { // całe wejście z potoku albo z klawiatury
      const s = this.stdin; if (s !== null) { if (this.wlasne === null) this.sh.we.i = this.sh.we.t.length; return s; } const t = yield { k: 'stdin' }; if (t === null) throw CT.PRZERWIJ; return t;
    }
    *wiersz(p) { // jeden wiersz: read, set /p; null = koniec danych
      const w = this.wlasne !== null ? this.strum = this.strum || { t: this.wlasne, i: 0 } : this.sh.we;
      if (w) { if (w.i >= w.t.length) return null; const j = w.t.indexOf('\n', w.i), k = j < 0 ? w.t.length : j, x = w.t.slice(w.i, k); w.i = k + 1; return x; }
      const o = yield { k: 'line', p: p || '' }; if (o === null) throw CT.PRZERWIJ; return o;
    }
  }
  CT.PRZERWIJ = { przerwij: 1 };
  CT.jestNul = (m, p) => F.win(m) ? /^nul:?$/i.test(p) : p === '/dev/null';
  CT.zapisz = (sh, p, tekst, dopisz) => {
    const m = sh.m; if (CT.jestNul(m, p)) return null; if (!p) return 'ENOENT';
    const r = F.get(m, p);
    if (r.node && r.node.d) return 'EISDIR'; if (!r.node && r.err !== 'ENOENT') return r.err; if (!r.node && /[\/\\]$/.test(p)) return 'EISDIR';
    if (F.win(m) && /[<>"|?*:]/.test(r.seg[r.seg.length - 1])) return 'EBADNAME';
    if (r.node ? r.node.r || !F.wolno(m, r.seg, r.node, 2) : !F.wpis(m, r.seg)) return 'EACCES';
    const t = sh.env.now(), stary = r.node, baza = dopisz && stary ? stary : null;
    const nowy = { ...(stary || { n: r.seg[r.seg.length - 1] }), t, c: (baza ? baza.c : '') + tekst }; if (!baza) delete nowy.v; delete nowy.a; delete nowy.s; delete nowy.gz;
    if (tekst && F.free(m) + (stary ? F.blocks(m, stary) : 0) < F.blocks(m, nowy)) { if (!baza) sh.m = F.put(m, r.seg, { ...nowy, c: '' }, t); return 'ENOSPC'; }
    sh.m = F.put(m, r.seg, nowy, t); return null;
  };

  // sh: {m, env, kod, el, zd, …}; env: {emit, now, cols, rows, lang, hist}
  const NA_ERR = { err: 1, sym: 1, nagl: 1 };
  CT.powloka = (m, env) => {
    const sh = { m, env, kod: m.kod || 0, el: m.kod || 0, zd: [], celOut: null, celErr: null, we: null, par: { n: F.win(m) ? '' : 'bash', a: [] }, skrypt: null, linia: 1, kroki: 0, forz: {}, echo: true };
    sh.emit = (t, c) => { // komunikat błędu w skrypcie zaczyna się od nazwy skryptu i numeru wiersza
      if (c === 'err' && sh.skrypt && t.startsWith('bash: ')) t = sh.skrypt + ': line ' + sh.linia + ': ' + t.slice(6);
      const cel = NA_ERR[c] ? sh.celErr : sh.celOut; if (cel) cel.b += t; else env.emit(t, c === 'nagl' ? undefined : c);
    };
    sh.ev = (typ, d) => { if (sh.zd.length < 3000) sh.zd.push({ typ, ...d }); }; return sh;
  };
  const P_ = m => F.win(m) ? CT.cmd : CT.bash;
  CT.uruchom = function* (m, linia, env) {
    const wpisana = linia; linia = CT.skroty(m, linia); const sh = CT.powloka(m, env), P = P_(m); let plan, dop = '';
    for (;;) {
      try { plan = P.parsuj(linia, sh); break; } catch (e) {
        if (e && e.niepelne && env.pytania !== false && !e.koniec) { const d = yield { k: 'line', p: P.dalej, dalszy: 1 }; if (d === null) { sh.emit('^C\n'); sh.kod = sh.el = 130; sh.ev('ctrlc', {}); return koniec(); } linia += '\n' + d; dop += '\n' + d; continue; }
        CT.bladSkladni(sh, e); return koniec();
      }
    }
    function koniec() { sh.m = { ...sh.m, kod: F.win(sh.m) ? sh.el : sh.kod }; return { m: sh.m, kod: sh.kod, zd: sh.zd, linia: wpisana + dop }; }
    try { yield* CT.lista(sh, P, plan); } catch (e) {
      sh.celOut = sh.celErr = null; sh.skrypt = null;
      if (e === CT.PRZERWIJ) { sh.emit('^C\n'); sh.kod = sh.el = 130; sh.ev('ctrlc', {}); }
      else if (e && e.wyjscie !== undefined) { sh.kod = sh.el = e.wyjscie; sh.ev('wyjscie', {}); }
      else if (e && e.koniecBat) { /* plik .bat uruchomiony bez call kończy cały łańcuch */ }
      else if (e && e.petla) sh.emit('bash: ' + e.petla + ": only meaningful in a `for', `while', or `until' loop\n", 'err');
      else if (e && e.zaDlugo) { sh.emit('[CappyTerminal] ' + CT.L(env.lang, 'Pętla kręci się bez końca, więc ją zatrzymuję. Prawdziwy system czekałby na Ctrl+C.', 'The loop never ends, so I am stopping it. A real system would wait for Ctrl+C.') + '\n', 'sym'); sh.kod = sh.el = 130; sh.ev('ctrlc', {}); }
      else throw e;
      sh.m = { ...sh.m, user: m.user };
    }
    return koniec();
  };
  CT.bladSkladni = (sh, e) => {
    const win = F.win(sh.m);
    if (e && e.granica) { sh.ev('granica', { rodzaj: 'skladnia', co: e.granica }); sh.emit(CT.L(sh.env.lang, '[CappyTerminal] Tego zapisu symulator jeszcze nie zna: ', '[CappyTerminal] The simulator does not know this syntax yet: ') + e.granica + '\n', 'sym'); sh.kod = sh.el = 2; }
    else if (e && e.skladnia) { if (e.l) sh.linia = e.l; for (const l of e.skladnia) sh.emit(l + '\n', 'err'); sh.ev('blad', { t: e.skladnia[0] || 'syntax error near' }); sh.kod = sh.el = win ? 1 : 2; }
    else throw e;
  };
  CT.lista = function* (sh, P, plan) {
    for (const l of plan) {
      if (l.op === '&&' && sh.kod !== 0) continue; if (l.op === '||' && sh.kod === 0) continue;
      yield* potok(sh, P, l.potok); if (l.neg) sh.kod = sh.kod ? 0 : 1;
    }
  };
  // Uruchamia f z przechwyconym wyjściem i zwraca tekst
  CT.przechwyc = function* (sh, f) { const o = sh.celOut, c = sh.celOut = { b: '' }; try { yield* f(); } finally { sh.celOut = o; } return c.b; };
  function* potok(sh, P, etapy) {
    if (++sh.kroki % 300 === 0 && (yield { k: 'oddech' }) === 'stop') throw CT.PRZERWIJ; if (sh.kroki > 60000) throw { zaDlugo: 1 };
    const wiele = etapy.length > 1, cmd = P.nazwa === 'cmd'; if (wiele) sh.ev('potok', { n: etapy.length });
    let wej = null; const przed = sh.m;
    for (let i = 0; i < etapy.length; i++) {
      const ost = i === etapy.length - 1, E = etapy[i]; if (E.l) sh.linia = E.l;
      const e = cmd ? P.rozwin(E, sh) : yield* P.rozwin(E, sh), so = sh.celOut, se = sh.celErr;
      let stdin = i ? wej : null, zle = false, zPliku = false; wej = '';
      const rura = ost ? null : { b: '' }, pliki = []; let out = rura || so, err = se;
      const wyj = r => r.op === '>' || r.op === '>>', fd = r => r.fd || 1, ostZapis = f => e.red.filter(r => wyj(r) && fd(r) === f).pop();
      for (const r of e.red) {
        if (r.op === '2>&1') { err = out; continue; } if (r.op === '1>&2') { out = err; continue; }
        if (cmd && wyj(r) && r !== ostZapis(fd(r))) continue; // cmd otwiera tylko ostatni cel
        if (r.zly) { sh.emit(r.zly + '\n', 'err'); zle = true; break; }
        if (r.tekst !== undefined) { stdin = r.tekst; continue; }
        if (r.op === '<') { sh.ev('wejscie', {}); const w = new Kontekst(sh, '', []).read(r.p); if (w.err) { zle = P.bladPlik(sh, r.p, w.err); break; } stdin = w.c; zPliku = true; continue; }
        sh.ev('zapis', { dopisz: r.op === '>>', p: r.p, fd: fd(r) }); const b = CT.zapisz(sh, r.p, '', r.op === '>>'); if (b) { zle = P.bladPlik(sh, r.p, b); break; }
        const c = { b: '', p: r.p }; pliki.push(c); if (r.fd === 2) err = c; else out = c; if (r.fd === 3) err = c;
      }
      if (zle) { sh.kod = sh.el = 1; if (cmd) return; if (rura) wej = ''; continue; }
      let k = 0, c = null; sh.celOut = out; sh.celErr = err; const przedEtapem = sh.m, we0 = sh.we;
      try {
        if (e.typ) { if (stdin !== null) sh.we = { t: stdin, i: 0 }; yield* P.zlozony(sh, e); k = sh.kod; }
        else if (e.name === '' || e.name === undefined) { k = e.kod || 0; if (e.pusty) yield* e.pusty(); }
        else { c = new Kontekst(sh, e.name, e.args, { wlasne: stdin, zPliku, raw: e.raw, tty: !out && sh.env.tty !== false, e }); k = yield* P.wykonaj(c); if (k === undefined) k = 0; }
      } catch (x) { if (c && x === CT.PRZERWIJ) sh.ev('cmd', { name: c.kanon || e.name, args: e.args.map(a => a.v === undefined ? a : a.v), kod: 130 }); throw x;
      } finally { sh.celOut = so; sh.celErr = se; sh.we = we0; if (e.po) e.po(); }
      if (wiele && !e.wspolna) sh.m = { ...sh.m, cwd: przed.cwd, env: przed.env, zm: przed.zm };
      if (c) sh.ev('cmd', { name: c.kanon || e.name, args: e.args.map(a => a.v === undefined ? a : a.v), kod: k, zmiana: sh.m.root !== przedEtapem.root });
      for (const q of pliki) if (q.b) {
        const b = CT.zapisz(sh, q.p, q.b, true);
        if (b === 'ENOSPC') { sh.emit(cmd ? 'There is not enough space on the disk.\n' : (REJ.linux[e.name] && REJ.linux[e.name].wbud ? 'bash: ' : '') + (e.name || 'bash') + ': write error: No space left on device\n', 'err'); sh.ev('blad', { t: 'No space left on device' }); k = 1; }
      }
      if (rura) wej = rura.b; sh.kod = k; if (!c || !c.bezEl) sh.el = k;
    }
  }
  // Skróty (alias, doskey) działają tylko w wierszu wpisanym z klawiatury, nie w skryptach
  CT.skroty = (m, linia) => {
    if (!m.al || !Object.keys(m.al).length) return linia; const ma = n => Object.prototype.hasOwnProperty.call(m.al, n);
    if (F.win(m)) { const x = /^(\S+)(?:\s+([^]*))?$/.exec(linia), n = x && x[1].toLowerCase(); if (!x || !ma(n)) return linia; const r = x[2] || '', a = r.match(/(?:"[^"]*"|\S)+/g) || []; return m.al[n].replace(/\$([*1-9tgblTGBL$])/g, (y, z) => z === '*' ? r : /\d/.test(z) ? a[z - 1] || '' : { t: ' & ', g: '>', b: '|', l: '<', $: '$' }[z.toLowerCase()]); }
    const rozwin = (s, byly) => { let w = '', i = 0, start = true, q = ''; while (i < s.length) { const z = s[i]; if (q) { if (z === '\\' && q === '"') { w += z; i++; } else if (z === q) q = ''; w += s[i++] || ''; continue; } if (start && /[\w.-]/.test(z)) { const n = /^[\w.-]+/.exec(s.slice(i))[0], po = s[i + n.length]; i += n.length; if (ma(n) && !byly.includes(n) && (po === undefined || /[\s|&;<>()]/.test(po))) w += rozwin(m.al[n], byly.concat(n)); else w += n; start = po === '='; if (start) start = false; else if (['do', 'then', 'else', 'if', 'while', 'time'].includes(n)) start = true; continue; } if (z === '"' || z === "'") { q = z; start = false; } else if (/[|&;(\n]/.test(z)) start = true; else if (!/\s/.test(z)) start = false; if (z === '\\') { w += z; i++; } w += s[i++] || ''; } return w; };
    return rozwin(linia, []);
  };
  CT.L = (lang, pl, en) => lang === 'en' ? en : pl;
  CT.Kontekst = Kontekst;

  // Działania całkowite: $(( )) i set /a. zm(nazwa) → liczba, ust(nazwa, liczba)
  CT.licz = (s, zm, ust) => {
    const T = s.match(/\s*(\*\*|<<|>>|<=|>=|==|!=|&&|\|\||\+\+|--|[-+*\/%]=|0x[\da-f]+|\d+|[A-Za-z_]\w*|\$[A-Za-z_]\w*|[-+*\/%()<>!~&|^=,?:])/gi) || []; if (T.join('').replace(/\s/g, '') !== s.replace(/\s/g, '')) throw { dzialanie: 'syntax', co: s };
    const t = T.map(x => x.trim().replace(/^\$/, '')); let i = 0; const POZ = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']], nazwa = x => /^[A-Za-z_]\w*$/.test(x || '');
    const D = { '||': (a, b) => +(!!a || !!b), '&&': (a, b) => +(!!a && !!b), '|': (a, b) => a | b, '^': (a, b) => a ^ b, '&': (a, b) => a & b, '==': (a, b) => +(a === b), '!=': (a, b) => +(a !== b), '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '<<': (a, b) => a << b, '>>': (a, b) => a >> b, '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => { if (!b) throw { dzialanie: 'zero' }; return Math.trunc(a / b); }, '%': (a, b) => { if (!b) throw { dzialanie: 'zero' }; return a % b; } };
    const przyp = () => { if (nazwa(t[i]) && /^([-+*\/%]?=)$/.test(t[i + 1] || '')) { const n = t[i], o = t[i + 1]; i += 2; const w = przyp(), v = o === '=' ? w : D[o[0]](zm(n), w); ust(n, v); return v; } return bin(0); };
    const bin = p => { if (p === POZ.length) return pot(); let a = bin(p + 1); while (POZ[p].includes(t[i])) { const o = t[i++]; a = D[o](a, bin(p + 1)); } return a; };
    const pot = () => { const a = un(); if (t[i] === '**') { i++; return a ** pot(); } return a; };
    const un = () => { const x = t[i++]; if (x === undefined) throw { dzialanie: 'brak' }; if (x === '-') return -un(); if (x === '+') return un(); if (x === '!') return +!un(); if (x === '~') return ~un(); if (x === '(') { const v = przecinek(); if (t[i++] !== ')') throw { dzialanie: 'nawias' }; return v; }
      if (x === '++' || x === '--') { const n = t[i++]; const v = zm(n) + (x === '++' ? 1 : -1); ust(n, v); return v; } if (/^\d|^0x/i.test(x)) return Number(x); if (nazwa(x)) { const v = zm(x); if (t[i] === '++' || t[i] === '--') ust(x, v + (t[i++] === '++' ? 1 : -1)); return v; } throw { dzialanie: 'brak' }; };
    const przecinek = () => { let v = przyp(); while (t[i] === ',') { i++; v = przyp(); } return v; }; if (!t.length) return 0; const v = przecinek(); if (i < t.length) throw { dzialanie: 'syntax', co: s }; return v;
  };

  // Łamie długi wiersz całymi słowami; dalsze wiersze zaczynają się w kolumnie kol, równo z opisem. cols = 0: bez łamania (plik, potok).
  CT.zawin = (t, cols, kol) => {
    if (!cols || t.length <= cols) return t; if (cols - kol < 12) kol = Math.min(kol, 2); const w = []; let l = t.slice(0, kol), pusty = true;
    for (let s of t.slice(kol).split(' ')) { if (!pusty && l.length + 1 + s.length > cols) { w.push(l); l = ' '.repeat(kol); pusty = true; } while (s.length > cols - l.length && pusty) { const n = cols - l.length; w.push(l + s.slice(0, n)); s = s.slice(n); l = ' '.repeat(kol); } l += (pusty ? '' : ' ') + s; pusty = false; }
    w.push(l); return w.join('\n');
  };
  // Strony pomocy powstają z opisów w pomoc.js, więc --help, man i /? zawsze zgadzają się z tym, co symulator umie.
  CT.pomoc = (os, nazwa, lang, styl, cols) => {
    const d = CT.OPISY[os][nazwa]; if (!d) return null; const L = x => x[lang === 'en' ? 1 : 0], w = [], szer = Math.max(6, ...d.o.map(o => o[0].length)) + 3;
    const op = pre => d.o.map(o => CT.zawin(pre + o[0].padEnd(szer) + L(o.slice(1)), cols, pre.length + szer)), z = (t, kol) => CT.zawin(t, cols, kol);
    if (styl === 'man') {
      w.push(nazwa.toUpperCase() + '(1)'.padEnd(20) + 'CappyTerminal', '', L(['NAZWA', 'NAME']), z('       ' + nazwa + ' - ' + L(d.d), 7), '', L(['SKŁADNIA', 'SYNOPSIS']), ...d.s.map(s => z('       ' + s, 11)));
      if (d.o.length) w.push('', L(['OPCJE', 'OPTIONS']), ...op('       '));
      w.push('', L(['PRZYKŁADY', 'EXAMPLES']), ...d.p.map(p => z('       ' + p, 11)), '', L(['UWAGA', 'NOTE']), z('       ' + L(['To skrót: wymienia tylko opcje, które zna symulator.', 'This is a short version: only options the simulator knows.']), 7));
    } else if (os !== 'linux') {
      w.push(z(L(d.d) + '.', 0), '', ...d.s.map(s => z(s.replace(/^\S+/, x => x.toUpperCase()), 6)), ''); if (d.o.length) w.push(...op('  '), ''); w.push(L(['Przykłady:', 'Examples:']), ...d.p.map(p => z('  ' + p, 6)));
    } else {
      w.push(...d.s.map((s, i) => z((i ? '  or:  ' : 'Usage: ') + s, 7)), z(L(d.d) + '.', 0), ''); if (d.o.length) w.push(...op('  ')); w.push('', L(['Przykłady:', 'Examples:']), ...d.p.map(p => z('  ' + p, 6)));
    }
    return w.join('\n') + '\n';
  };
})(globalThis.CT);
