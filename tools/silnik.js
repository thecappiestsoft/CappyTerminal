'use strict';
// Wczytuje silnik do Node i daje prosty sterownik: komendy po kolei, odpowiedzi z listy.
const path = require('path'), S = path.join(__dirname, '..', 'src', 'js');
const PLIKI = ['fs', 'powloka', 'bash', 'linux', 'cmd', 'windows', 'uslugi', 'admin', 'winadmin', 'pomoc', 'pomoc2', 'komendy3', 'dos', 'swiat', 'lekcje', 'usterki', 'lekcje2', 'lekcje3', 'fabula', 'gra', 'wyjasnij'];
for (const p of PLIKI) { const f = path.join(S, p + '.js'); if (require('fs').existsSync(f)) require(f); }
const CT = globalThis.CT;
// → {m, out, err, all, zd, kod, pyt}; odp: lista odpowiedzi na pytania (line/key/stdin/sleep/edit)
function wykonaj(m, linia, o) {
  o = o || {}; let out = '', err = '', all = ''; const odp = (o.odp || []).slice(), pyt = [];
  const env = { emit: (t, c) => { all += t; if (c === 'err') err += t; else out += t; }, now: o.now || (() => Date.now()), cols: o.cols || 80, rows: o.rows || 24, lang: o.lang || 'pl', hist: o.hist || [], pytania: o.pytania !== false, tty: o.tty, czysc: () => { all += '[CZYSC]'; } };
  const g = CT.uruchom(m, linia, env); let r = g.next();
  while (!r.done) {
    const y = r.value; pyt.push(y); let w;
    if (y.k === 'oddech') w = undefined; else if (y.k === 'sleep') w = y.bezKonca && pyt.filter(p => p.k === 'sleep').length > 3 ? 'stop' : undefined;
    else if (y.k === 'pager') { all += y.t; out += y.t; }
    else if (y.k === 'edit') { if (o.edycja !== undefined) y.zapisz(y.n, o.edycja); }
    else { if (y.p) { all += y.p; out += y.p; } w = odp.length ? odp.shift() : null; if (y.p && w !== null) { all += w + '\n'; out += w + '\n'; } }
    r = g.next(w);
  }
  return { ...r.value, out, err, all, pyt };
}
module.exports = { CT, wykonaj };
