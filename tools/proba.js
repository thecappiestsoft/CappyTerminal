const { CT } = require('./silnik.js'); module.exports = function przejdz(os, nr, lang, linie, o) {
  o = o || {}; const P = o.P || CT.nowyPostep(); P.lang = lang; const s = new CT.Sesja(P, os, nr, null, o.stan), wyn = []; let all = '';
  for (const l of linie) { const g = s.uruchom(l, { emit: t => { all += t; }, cols: 80, rows: 24, czysc() {} }); let r = g.next(), n = 0; while (!r.done) { const y = r.value; let w; if (y.k === 'sleep' && y.bezKonca && ++n > 2) w = 'stop'; if (y.k === 'line') w = y.dalszy ? null : 'y'; if (y.k === 'oddech') w = undefined; if (y.k === 'key') w = ' '; if (y.k === 'stdin') w = ''; r = g.next(w); } wyn.push(r.value); } return { s, P, wyn, all };
};
