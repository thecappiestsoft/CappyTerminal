'use strict';
// Porównuje symulator z prawdziwym cmd (Windows) i Git Bash na tym samym drzewie plików.
// node tools/porownaj.js [windows|linux] [część/wszystkich]
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { CT, wykonaj } = require('./silnik.js'), { wiele } = require('./wyrocznia.js'), D = require('./drzewo.js'), F = CT.FS;
const sys = process.argv[2] || 'windows', [nr, ile] = (process.argv[3] || '1/1').split('/').map(Number);
let L = fs.readFileSync(path.join(__dirname, 'porownanie-' + sys + '.txt'), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('//')).filter((l, i) => i % ile === nr - 1);
function maszyna(kat) { // ta sama ścieżka co prawdziwy folder tymczasowy, więc komunikaty z pełną ścieżką też się porównują
  const seg = sys === 'windows' ? kat.slice(3).split('\\') : ('/tmp/' + path.basename(path.dirname(kat)) + '/' + path.basename(kat)).split('/').filter(Boolean);
  let m = CT.maszyna(sys, {}); for (let i = 1; i <= seg.length; i++) if (!F.walk(m, seg.slice(0, i)).node) m = F.put(m, seg.slice(0, i), F.dir(seg[i - 1], [], D.CZAS));
  const w = D.wszystkie(sys); for (const k of D.KATALOGI) m = F.put(m, seg.concat(k.split('/')), F.dir(k.split('/').pop(), [], D.CZAS));
  for (const k in w) m = F.put(m, seg.concat(k.split('/')), F.file(k.split('/').pop(), w[k].replace(/\r\n/g, '\n'), D.CZAS, k === D.UKRYTE.windows ? { h: 1 } : {}));
  for (const k of D.KATALOGI.slice().reverse()) { const s = seg.concat(k.split('/')); m = F.put(m, s, { ...F.walk(m, s).node, t: D.CZAS }); }
  if (sys === 'linux') m = { ...m, home: seg, env: { ...m.env, HOME: '/' + seg.join('/') } }; return { ...m, cwd: seg };
}
// Różnice, których nie da się albo nie trzeba odtwarzać: numer dysku, wolne miejsce, język błędów systemowych, wersja msys zamiast glibc.
function norm(t, kat) {
  t = t.replace(/\r\n/g, '\n').replace(/^\t(    \w[^\r\n]*)\r100% *$/gm, '100%    $1').replace(/\r/g, '').split(kat).join('@').split(kat.toUpperCase()).join('@').split(kat.toUpperCase().slice(2)).join('@');
  if (sys === 'windows') t = t.replace(/(Started|Ended) : .*/g, '$1 : DATA').replace(/^(-rw\S+|drw\S+)( +0){3}? +(\d+) \S+ \d\d \d\d:\d\d /gm, '$1 $3 DATA ').replace(/ +[\d\u00a0]+ Bytes\/sec| +[\d,]+ MegaBytes\/min/g, ' N').replace(/^\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d ERROR/gm, 'ERROR').replace(/Nie mo.na utworzy. pliku, kt.ry ju. istnieje\./g, 'Cannot create a file when that file already exists.').replace(/tar: Error exit delayed from previous errors\./, x => x.slice(0, -1)).replace(/Volume in drive C is .*/g, 'VOL').replace(/Serial Number is .*/gi, 'SER').replace(/listing for volume .*/, 'VOL').replace(/Dir\(s\) +[\d\u00a0]+ bytes free/g, 'Dir(s) WOLNE').replace(/^\d\d\.\d\d\.20\d\d  \d\d:\d\d(?=    <DIR>          \.\.?$)/gm, 'DATA').replace(/Version [\d.]+\]/, 'WERSJA').replace(/\d\d\.\d\d\.\d{4}  \d\d:\d\d(?= +0 n\.txt)/, 'DATA')
    .replace(/<a6>/g, '─').replace(/^[-─+L├└│ ]+(?=\S)/gm, x => x.replace(/[+├]/g, '├').replace(/[L└]/g, '└').replace(/─/g, '─')).replace(/Nie mo.{1,4}na odnale.{2,8} okre.{1,4}lonego pliku\./g, CT.W.nofile).replace(/System nie mo.{1,4}e odnale.{2,8} okre.{1,4}lonej .{1,4}cie.{1,4}ki\./g, CT.W.nopath).replace(/Odmowa dost.{1,4}pu\./g, CT.W.denied).replace(/Katalog nie jest pusty\./g, CT.W.notempty).replace(/Nazwa katalogu jest nieprawid.owa\./g, CT.W.baddir).replace(/Nazwa pliku, nazwa katalogu lub sk.adnia etykiety woluminu jest niepoprawna\./g, CT.W.badname).replace(/Nie mo.na odnale.. dysku\./g, CT.W.nodrive)
    .split('\n').map(l => /^[│├└─ -]/.test(l) && /tree/.test(norm.linia) ? l.replace(/─/g, '-').replace(/│/g, '-') : l).join('\n');
  else t = t.replace(/\/usr\/bin\/bash: (-c: )?line \d+: /g, 'bash: ').replace(/^bash: `.*\n/gm, '').replace(/unknown option -- (\w{2,})/g, "unrecognized option '--$1'").replace(/PATTERN \[FILE/g, 'PATTERNS [FILE').replace(/requires an argument -- (\w)$/gm, "requires an argument -- '$1'").replace(/unknown option -- (\w)/g, "invalid option -- '$1'").replace(/\w+ +\d{6}|root root|kapi kapi/g, 'WLASC').replace(/^(d\S+) +\d+ WLASC +\d+/gm, '$1 N WLASC ROZM').replace(/^(-\S+ +\d+ WLASC) +/gm, '$1 ').replace(/^total .*/gm, 'total').replace(/^bash: (cd: usage|cd: -x)/gm, 'bash: $1').replace(/\w{3} [ \d]\d \d\d:\d\d(?= \.\.?$)/gm, 'DATA').split('/tmp/' + path.basename(path.dirname(kat)) + '/' + path.basename(kat)).join('@').replace(/^clear: .*\n[^]*/m, x => x.split('\n')[0] + '\n');
  return t.replace(/ after \d+ ms/, ' after N ms').replace(/[ \t]+$/gm, '');
}
const roznica = (a, b) => { a = a.split('\n'); b = b.split('\n'); let i = 0, j = 0; while (i < a.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++; return '\n' + a.slice(i, a.length - j).map(x => '  system    | ' + x).concat(b.slice(i, b.length - j).map(x => '  symulator | ' + x)).join('\n'); };
(async () => {
  const roz = l => { const m = /^\[(.*?)\] ([^]*)$/.exec(l); if (!m) return [null, l]; const n = sys === 'windows' ? 't.bat' : 't.sh', e = sys === 'windows' ? '\r\n' : '\n'; return [{ [n]: m[1].split('¶').join(e) + e }, m[2]]; }; // [wiersz¶wiersz] polecenie: najpierw zapisz skrypt t.bat albo t.sh
  const zad = L.map(l0 => { const [pliki, l] = roz(l0); const [linia, s] = l.replace(/^~ /, '').split(' <<< '); return { sys, linia, stdin: s && s.split('\\n').join('\r\n') + '\r\n', luz: l.startsWith('~ '), pliki }; });
  const w = await wiele(zad, 5); let ok = 0; const zle = [];
  for (const r of w) {
    norm.linia = r.linia; let prawda = norm(r.out, r.kat); let mm = maszyna(r.kat); if (r.pliki) for (const k in r.pliki) mm = F.put(mm, mm.cwd.concat(k), F.file(k, r.pliki[k].replace(/\r\n/g, '\n'), D.CZAS)); const s = wykonaj(mm, r.linia, { pytania: false, tty: false, odp: r.stdin ? r.stdin.split('\r\n').slice(0, -1) : [] }); let sym = norm(s.all.replace(/\^C\n$/, ''), r.kat);
    if (sys === 'linux') sym = sym.replace(/\/home\/kapi/g, '@'); const klucz = t => r.luz || /^type .* |^find|^copy (nic|\*\.zzz)/.test(r.linia) ? t.split('\n').filter(Boolean).sort().join('\n') : t;
    if (r.stdin) { prawda = prawda.replace(/\n+/g, '\n'); sym = sym.replace(/\n+/g, '\n'); }
    if (klucz(prawda) === klucz(sym)) ok++; else zle.push('✗ ' + (r.pliki ? '[' + Object.values(r.pliki)[0].replace(/\r?\n/g, '¶') + '] ' : '') + r.linia + roznica(prawda, sym));
  }
  console.log(zle.join('\n\n')); console.log(`\n${sys} ${nr}/${ile}: zgodne ${ok} z ${w.length}`); process.exitCode = zle.length ? 1 : 0;
})();
