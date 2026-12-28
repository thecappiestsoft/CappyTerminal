'use strict';
// Zrzuty ekranów do obejrzenia: node tools/ogladanie.js [filtr] → tools/out
const path = require('path'), fs = require('fs'); process.env.SHOTS = path.join(__dirname, 'out'); fs.mkdirSync(process.env.SHOTS, { recursive: true }); const T = require('./chrome.js'), f = process.argv[2] || '';
const wpisz = async (t, ...l) => { for (const x of l) { await t.ev(`(()=>{const T=CT.app.S.T;T.pole.value=${JSON.stringify(x)};T.enter()})()`); await t.until("['gotowe','key','line','stdin','sleep','pager','edytor','zamek'].includes(CT.app.S.T.stan)"); } };
const S = [
  ['start', '#', [[1366, 700], [1920, 1080], [360, 640], [320, 568], [740, 360]]],
  ['linux', '#linux', [[1366, 700], [1920, 1080], [360, 640], [360, 340]], ['ls -la', 'cat notatki_kapi.txt | head -n 3', 'ps aux | grep nginx', 'brak']],
  ['wyjasnij', '#linux', [[1366, 700], [360, 640]], ['ls'], "CT.UI.P.wyjasniaj=true;CT.app.S.T.wpisz('ps aux | grep -i nginx > wynik.txt');1"],
  ['drzewo', '#windows', [[1366, 700], [360, 640]], ['cd praca'], "CT.app.S.arkusz('drzewo');1", ['mkdir nowy', 'echo hej> nowy\\\\plik.txt']],
  ['komendy', '#linux', [[1366, 700], [360, 640]], [], "CT.app.S.arkusz('komendy');document.querySelector('.k-lista details').open=true;1"],
  ['nano', '#linux', [[1366, 700], [360, 640]], ['nano nowy.txt']], ['top', '#linux', [[1366, 700]], ['top']], ['dos', '#dos/0', [[1366, 700], [1920, 1080], [360, 640]], ['dir', 'mem']], ['dosmenu', '#dos', [[1366, 700], [360, 640]]], ['misja', '#dos/1', [[1366, 700], [360, 640]], ['dir']],
  ['serwer', '#serwer', [[1366, 700], [360, 640]]], ['kod', '#z/ABC', [[1366, 700], [360, 640]]], ['klasa', '#klasa', [[1366, 700], [360, 640]]], ['raport', '#linux', [[1366, 700], [360, 640], [320, 568]], ['sudo rm -rf /']],
  ['ciemno', '#linux', [[1366, 700]], ['ls'], "CT.UI.P.ciemno=true;CT.UI.zastosuj();1"], ['arkusz', '#dos/3', [[360, 640], [320, 568]], ['mem'], "CT.app.S.arkusz('kapi');1"],
];
(async () => { const B = await T.browser(), pr = S.filter(s => s[0].includes(f)); let i = 0; const praca = async () => { while (i < pr.length) { const [n, a, r, l, js, l2] = pr[i++]; try { const t = await B.tab(B.base + 'index.html?lang=pl' + a); if (process.env.EN) await t.ev("CT.UI.P.lang='en';CT.UI.zastosuj();CT.app.trasa();1"); await t.size(...r[0]); await T.wait(300); if (l) await wpisz(t, ...l); if (js) await t.ev(js); if (l2) await wpisz(t, ...l2); if (n === 'raport') await t.until("document.querySelector('.raport')"); await T.wait(700); for (const [w, h] of r) { await t.shot(n + '-' + w + 'x' + h, w, h); const p = await t.ev(`JSON.stringify([document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight])`); if (p !== '[0,0]') console.log(n, w + 'x' + h, 'wystaje', p); } } catch (e) { console.log('✗', n, e.message.slice(0, 300)); } } }; await Promise.all([praca(), praca(), praca(), praca()]); await B.close(); process.exit(0); })();
