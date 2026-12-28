'use strict';
// Przechodzi wszystkie lekcje: oba systemy, oba języki, każde rozwiązanie wzorcowe i gotowe podpowiedzi. node tools/lekcje.js [część/wszystkich]
const { CT: _ } = require('./silnik.js'), przejdz = require('./proba.js'), CT = globalThis.CT, [nr, ile] = (process.argv[2] || '1/1').split('/').map(Number); let zle = 0, n = 0, i = 0;
for (const os of ['linux', 'windows', 'dos']) for (let l = 1; l <= CT.ile(os); l++) for (const lang of ['pl', 'en']) for (const wy of CT.WARIANTY && CT.WARIANTY[l] || [undefined]) {
  if (i++ % ile !== nr - 1) continue; const P0 = () => { const P = CT.nowyPostep(); if (wy) { P.wybor[l === 13 ? os + '/11' : os] = wy; } return P; }, x = CT.lekcja(os, l, lang, { ...CT.stanDla({ ...P0(), lang }, os), ziarno: 7 });
  const W = x.wzor.map((w, k) => ['wzór ' + (k + 1), wy === 'skrot' && l === 7 ? [...x.cele[0].h[2], ...w] : w]); if (x.wzor.length < 2) { zle++; console.log('✗ za mało wzorów', os, l); } W.push(['podpowiedzi', x.cele.flatMap(c => c.h[2] || [])]);
  for (const [k, w] of W) { n++; const r = przejdz(os, l, lang, w, { P: P0(), stan: l === 15 || l === 30 ? { zaliczone: [], ziarno: 7 } : undefined }), kat = r.wyn.some(y => y.katastrofa); if (!r.s.koniec || kat) { zle++; console.log('✗', os, l, lang, wy || '', k, kat ? 'KATASTROFA' : '', r.s.zrobione.join(), '\n   ' + w.join('\n   ') + '\n' + r.all.slice(-700)); } }
}
// generator: każda usterka osobno i losowe zestawy
for (const os of ['linux', 'windows']) for (let z = 0; z < 60; z++) {
  if (i++ % ile !== nr - 1) continue; const U = CT.usterkiDla(os).map(u => u.id), ids = z < U.length ? [U[z]] : U, o = CT.zadanieZKodu(CT.zadanieKod({ os, ids, ile: z < U.length ? 1 : 1 + z % 6, ziarno: z * 997 })), lang = z % 2 ? 'en' : 'pl', st = { zad: o, osoba: z % 40, zaliczone: [] }, x = CT.lekcja(os, 'z', lang, st);
  const P1 = CT.nowyPostep(); P1.lang = lang; const s0 = new CT.Sesja(P1, os, 'z', null, st); if (s0.zrobione.some((q, k) => q && !x.cele[k].pilnuj)) { zle++; console.log('✗ usterka od razu naprawiona', os, x.usterki); }
  for (const w of [...x.wzor, x.cele.flatMap(c => c.h[2] || [])]) { n++; const r = przejdz(os, 'z', lang, w, { P: CT.nowyPostep(), stan: st }), kat = r.wyn.some(y => y.katastrofa); if (!r.s.koniec || kat) { zle++; console.log('✗ generator', os, x.usterki.join(), r.s.zrobione.join(), kat ? 'KATASTROFA' : '', '\n   ' + w.join('\n   ') + '\n' + r.all.slice(-500)); } }
}
console.log(`lekcje ${nr}/${ile}: ${n - zle} z ${n}`); process.exitCode = zle ? 1 : 0;
