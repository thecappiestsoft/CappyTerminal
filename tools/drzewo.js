'use strict';
// Jedno drzewo plików dla symulatora i dla prawdziwej powłoki (tools/porownaj.js).
const fs = require('fs'), path = require('path');
const PLIKI = {
  'a.txt': 'Banan\nala ma kota\nZebra\nala Ma psa\n',
  'b.log': 'INFO start\nERROR dysk pelny\nINFO praca\nerror siec\nINFO koniec\n',
  'dane.csv': 'Kapi;12;woda\nOla;7;trawa\nKapi;12;woda\nTim;30;siano\n',
  'liczby.txt': Array.from({ length: 15 }, (_, i) => 'linia ' + (i + 1)).join('\n') + '\n',
  'IMG_1.jpg': 'x'.repeat(1500), 'IMG_2.jpg': 'y'.repeat(20), 'IMG_10.jpg': 'z'.repeat(5000),
  'pusty.txt': '',
  'docs/raport.txt': 'Raport kapibary\nala tu tez jest\n',
  'docs/stare/r1.txt': 'stary raport 1\n', 'docs/stare/r2.log': 'ala i ERROR\n',
  'moje pliki/x.txt': 'spacja w nazwie\n',
};
const KATALOGI = ['docs', 'docs/stare', 'moje pliki', 'nic'];
const UKRYTE = { linux: '.ukryty', windows: 'ukryty.txt' };
const CZAS = Date.UTC(2026, 10, 5, 8, 7, 0); // 5 listopada 2026, 09:07 w Polsce
function wszystkie(os) {
  const w = {}; for (const k in PLIKI) w[k] = os === 'windows' ? PLIKI[k].replace(/\n/g, '\r\n') : PLIKI[k];
  w[UKRYTE[os]] = os === 'windows' ? 'sekret\r\n' : 'sekret\n'; return w;
}
function naDysk(cel, os) {
  fs.mkdirSync(cel, { recursive: true });
  for (const k of KATALOGI) fs.mkdirSync(path.join(cel, k), { recursive: true });
  const w = wszystkie(os); for (const k in w) fs.writeFileSync(path.join(cel, k), w[k]);
  const d = new Date(CZAS); for (const k of [...Object.keys(w), ...KATALOGI.slice().reverse()]) fs.utimesSync(path.join(cel, k), d, d);
}
module.exports = { PLIKI, KATALOGI, UKRYTE, CZAS, wszystkie, naDysk };
