'use strict';
// Kopiuje wspólny silnik z CappyTerminal do CappyPasta-Konsola: node tools/synchronizuj.js [--sprawdz]. Zmiany w silniku rób tylko w CappyTerminal.
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '..'), B = path.join(A, '..', 'CappyPasta-Konsola'), spr = process.argv.includes('--sprawdz'); let inne = 0;
const js = ['fs', 'powloka', 'bash', 'linux', 'cmd', 'windows', 'uslugi', 'admin', 'winadmin', 'pomoc', 'pomoc2', 'dos', 'swiat', 'lekcje', 'usterki', 'lekcje2', 'fabula', 'gra', 'wyjasnij', 'kapi', 'narzedzia', 'terminal', 'stanowisko'].map(x => `src/js/${x}.js`);
const reszta = ['src/css/kapi.css', 'src/css/wspolne.css', ...fs.readdirSync(path.join(A, 'fonts')).map(x => 'fonts/' + x), ...['silnik', 'lekcje', 'ikona', 'chrome', 'bundle', 'test', 'proba'].map(x => `tools/${x}.js`), 'tools/arkusz.py', 'LICENSE', '.gitignore'];
for (const f of [...js, ...reszta]) { const a = path.join(A, f), b = path.join(B, f); if (!fs.existsSync(a)) { console.log('brak', f); continue; } const t = fs.readFileSync(a); if (fs.existsSync(b) && fs.readFileSync(b).equals(t)) continue; inne++; if (spr) console.log('różni się', f); else { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.writeFileSync(b, t); } }
console.log(inne ? (spr ? 'Różnych plików: ' : 'Skopiowano: ') + inne : 'Silnik jest taki sam.'); if (spr && inne) process.exitCode = 1;
