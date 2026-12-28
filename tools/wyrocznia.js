'use strict';
// Uruchamia polecenia w prawdziwym cmd albo Git Bash, każde w świeżej kopii drzewa w folderze tymczasowym.
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const drzewo = require('./drzewo.js');
const ZAKAZ = /\bformat\b(?!\s*\/\?)|\bshutdown\b|\bmkfs|\bdd\b|rm\s.*\s["']?[\/~]|(del|erase|rd|rmdir)\s.*([a-z]:|\s\\|%)|\.\.[\\\/]\.\./i;
const SYS = process.env.SystemRoot || 'C:\\Windows';
const GIT = ['C:\\Program Files\\Git\\usr\\bin'].find(p => fs.existsSync(p));
function uruchom(sys, kat, linia, stdin) {
  if (ZAKAZ.test(linia)) return Promise.resolve({ out: '[ZABLOKOWANE]', kod: -1 });
  return new Promise(ok => {
    const env = sys === 'windows' ? { SystemRoot: SYS, PATH: SYS + '\\System32;' + SYS, COMSPEC: SYS + '\\System32\\cmd.exe', PATHEXT: '.COM;.EXE;.BAT;.CMD', USERNAME: 'kapi', DIRCMD: '', TEMP: os.tmpdir() }
      : { PATH: '/usr/bin:/bin', LC_ALL: 'C.UTF-8', HOME: kat, TZ: 'CET-1CEST', SystemRoot: SYS, TERM: 'dumb' };
    const p = sys === 'windows' ? spawn('cmd.exe', ['/d', '/s', '/c', '"' + linia + '"'], { cwd: kat, env, windowsVerbatimArguments: true, windowsHide: true })
      : spawn(GIT + '\\bash.exe', ['--noprofile', '--norc', '-c', 'exec 2>&1\n' + linia], { cwd: kat, env, windowsHide: true });
    const cz = []; let n = 0, stop = '';
    const ubij = w => { if (stop) return; stop = w; spawnSync('taskkill', ['/T', '/F', '/PID', '' + p.pid], { windowsHide: true }); };
    const z = b => { cz.push(b); n += b.length; if (n > 60000) ubij('[ZA DUŻO]'); };
    p.stdout.on('data', z); p.stderr.on('data', z); p.stdin.on('error', () => {}); p.stdin.end(stdin || '');
    const t = setTimeout(() => ubij('[CZAS]'), 9000);
    p.on('close', kod => { clearTimeout(t); ok({ out: dekoduj(Buffer.concat(cz), sys) + stop, kod }); });
  });
}
const CP852 = { 0xB3: '│', 0xC0: '└', 0xC3: '├', 0xC4: '─', 0xFF: '\u00a0', 0xA5: 'ą', 0x86: 'ć', 0xA9: 'ę', 0x88: 'ł', 0xE4: 'ń', 0xA2: 'ó', 0x98: 'ś', 0xAB: 'ź', 0xBE: 'ż', 0x97: 'Ś' };
function dekoduj(b, sys) { if (sys !== 'windows') return b.toString('utf8'); let s = ''; for (const c of b) s += c < 128 ? String.fromCharCode(c) : CP852[c] || '<' + c.toString(16) + '>'; return s; }
// zadania: [{sys, linia, stdin}] → [{..., out, kod}]
async function wiele(zadania, rownolegle = 6) {
  const baza = fs.mkdtempSync(path.join(os.tmpdir(), 'cappyterm-')); let i = 0; const wyn = [];
  const rob = async () => { while (i < zadania.length) { const n = i++, z = zadania[n], kat = path.join(baza, 't' + n);
    drzewo.naDysk(kat, z.sys); if (z.sys === 'windows') spawnSync('attrib', ['+h', path.join(kat, 'ukryty.txt')], { windowsHide: true });
    if (z.pliki) for (const k in z.pliki) fs.writeFileSync(path.join(kat, k), z.pliki[k]);
    const r = await uruchom(z.sys, kat, z.linia, z.stdin); wyn[n] = { ...z, ...r, kat }; } };
  await Promise.all(Array.from({ length: rownolegle }, rob));
  fs.rmSync(baza, { recursive: true, force: true }); return wyn;
}
module.exports = { wiele };
if (require.main === module) { // node tools/wyrocznia.js windows plik.txt  (linia „polecenie <<< wejście”)
  const sys = process.argv[2], L = fs.readFileSync(process.argv[3], 'utf8').split(/\r?\n/).filter(Boolean);
  wiele(L.map(l => { const [linia, s] = l.split(' <<< '); return { sys, linia, stdin: s && s.replace(/\\n/g, '\r\n') }; })).then(w => {
    for (const r of w) console.log('▶ ' + r.linia + '   [' + r.kod + ']\n' + r.out.split(r.kat).join('@').split(r.kat.toUpperCase()).join('@').replace(/\r\n/g, '\n').replace(/\r/g, '␍')); });
}
