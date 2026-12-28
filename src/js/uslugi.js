/* CappyTerminal – procesy, usługi i udawana sieć: wspólne dla Linuksa i Windows. Procesy i usługi to zwykłe dane w maszynie, więc „Cofnij czas” obejmuje je samo.
   proces: {pid, pp, u, n: nazwa, cmd, cpu: %, mem: MB, tty, st: stan, min: minuty działania, up: ignoruje TERM, usl: usługa, port}
   usługa: {n, opis, on: 1 działa | 0 stoi | -1 błąd, wl: 1 startuje z systemem, port, proc: wzór procesu, log: [[czas, tekst]], wym: [{p, re, t}], www: katalog strony} */
(function (CT) {
  'use strict';
  const F = CT.FS, U = CT.USL = {};
  U.znajdz = (m, n) => (m.svc || []).find(s => s.n.toLowerCase() === n.toLowerCase().replace(/\.service$/, '') || s.opis.toLowerCase() === n.toLowerCase());
  const zmien = (m, n, z) => ({ ...m, svc: m.svc.map(s => s.n === n ? { ...s, ...z } : s) });
  U.zmien = zmien; U.wpis = (m, n, t, tekst) => { const s = U.znajdz(m, n); return zmien(m, s.n, { log: (s.log || []).concat([[t, tekst]]).slice(-40) }); };
  U.pid = m => { let p = Math.max(1300, ...m.proc.map(x => x.pid)) + 7; if (F.win(m)) p = (p >> 2) * 4 + 4; return p; };
  // Port zajmuje działająca usługa albo dowolny proces z polem port
  U.porty = m => { const l = []; for (const s of m.svc || []) if (s.on === 1 && s.port) { const p = m.proc.find(x => x.usl === s.n); l.push({ port: s.port, udp: s.udp, adr: s.adr || '0.0.0.0', pid: p ? p.pid : 0, n: p ? p.n : s.n, u: p ? p.u : 'root', usl: s.n }); } for (const p of m.proc) if (p.port) l.push({ port: p.port, adr: '0.0.0.0', pid: p.pid, n: p.n, u: p.u }); return l.sort((a, b) => a.port - b.port); };
  U.start = (m, n, t) => {
    const s = U.znajdz(m, n); if (s.on === 1) return { m };
    let zle = null; for (const w of s.wym || []) { const r = F.walk(m, CT.sciezka(m.os, w.p)); if (!r.node || (w.re && !(new RegExp(w.re, 'm').test(r.node.c || ''))) || w.czyta && !F.wolno(m, r.seg, r.node, 4, w.czyta)) { zle = !r.node ? (w.brak || 'cannot open ' + F.str(m, r.seg) + ': ' + CT.OPIS.ENOENT) : w.re && !(new RegExp(w.re, 'm').test(r.node.c || '')) ? w.t : 'cannot open ' + F.str(m, r.seg) + ': ' + CT.OPIS.EACCES; break; } }
    const kto = s.port && U.porty(m).find(p => p.port === s.port); if (!zle && kto) zle = 'bind() to 0.0.0.0:' + s.port + ' failed (98: Address already in use)'; if (!zle && s.pisze && F.free(m) < 4096) zle = 'could not write to log file: No space left on device';
    if (zle) return { m: U.wpis(zmien(m, s.n, { on: -1, od: t }), s.n, t, zle), blad: zle };
    m = { ...m, proc: m.proc.concat({ st: 'Ss', cpu: 0, mem: 12, u: 'root', pp: 1, tty: '?', ...s.proc, usl: s.n, min: 0, od: t, pid: U.pid(m) }) }; return { m: U.wpis(zmien(m, s.n, { on: 1, od: t }), s.n, t, 'Started ' + s.opis + '.') };
  };
  U.stop = (m, n, t, stan, tekst) => { const s = U.znajdz(m, n); return U.wpis({ ...zmien(m, s.n, { on: stan || 0, od: t }), proc: m.proc.filter(p => p.usl !== s.n) }, s.n, t, tekst || 'Stopped ' + s.opis + '.'); };
  // Kończy proces razem z jego usługą
  U.zabij = (m, p, sila, t) => { if (p.usl) return U.stop(m, p.usl, t, sila ? -1 : 0, sila ? 'Main process exited, code=killed, status=9/KILL' : 'Stopped ' + (U.znajdz(m, p.usl) || {}).opis + '.'); return { ...m, proc: m.proc.filter(x => x.pid !== p.pid) }; };
  U.obciazenie = m => Math.min(100, m.proc.reduce((s, p) => s + (p.cpu || 0), 0)); U.pamiec = m => 900 + Math.round(m.proc.reduce((s, p) => s + (p.mem || 0), 0));
  U.minuty = (p, now) => p.od ? Math.max(0, (now - p.od) / 6e4) : p.min || 0;

  // Strony www w udawanej sieci → {kod, nag, c} albo {err: 6 | 7}
  const STAN = { 200: 'OK', 403: 'Forbidden', 404: 'Not Found' };
  U.http = (m, url) => {
    const x = /^(?:(\w+):\/\/)?([^\/:]+)(?::(\d+))?(\/[^?#]*)?/.exec(url); if (!x) return { err: 3 }; if (x[1] && !/^https?$/i.test(x[1])) return { err: 1, prot: x[1] }; const host = x[2], port = +(x[3] || (/^https$/i.test(x[1] || '') ? 443 : 80)), sc = x[4] || '/', h = CT.host(m, host); if (!h) return { err: 6, host };
    const swoj = h.ip === '127.0.0.1' || h.ip === m.net.ip; if (!h.zyje) return { err: 28, host, port }; let kod = 200, c = '';
    if (swoj) { const s = (m.svc || []).find(q => q.on === 1 && q.www && q.port === port); if (!s) return { err: U.porty(m).some(q => q.port === port && !q.udp) ? 52 : 7, host, port }; const seg = CT.sciezka(m.os, s.www).concat(sc.split('/').filter(q => q && q !== '..')); let r = F.walk(m, seg); if (r.node && r.node.d) r = F.walk(m, seg.concat('index.html')); if (!r.node) kod = 404; else { let dal = F.wolno(m, r.seg, r.node, 4, 'www-data'); for (let i = 1; i < r.seg.length; i++) if (!F.wolno(m, r.seg.slice(0, i), F.walk(m, r.seg.slice(0, i)).node, 1, 'www-data')) dal = false; if (dal) c = r.node.c; else kod = 403; } }
    else { if (!h.www || port !== 80 && port !== 443) return { err: 7, host, port }; c = h.www[sc]; if (c === undefined) kod = 404; }
    if (kod !== 200) c = '<html>\n<head><title>' + kod + ' ' + STAN[kod] + '</title></head>\n<body>\n<center><h1>' + kod + ' ' + STAN[kod] + '</h1></center>\n</body>\n</html>\n'; return { kod, c, stan: STAN[kod] };
  };
  // curl jest taki sam w obu systemach
  U.curl = function* (c, args) {
    const f = {}; let url = null; for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--head') f.I = 1; else if (a === '--silent') f.s = 1; else if (/^-[A-Za-z]+$/.test(a)) for (const z of a.slice(1)) { if (z === 'o') { f.o = args[++i]; if (!f.o) { c.err('curl: option -o: requires parameter'); c.err("curl: try 'curl --help' for more information"); return 2; } } else if ('IsS'.includes(z)) f[z] = 1; else { c.limit('flaga', '-' + z); c.err('curl: option -' + z + ': is unknown'); c.err("curl: try 'curl --help' for more information"); return 2; } } else if (a[0] === '-') { c.limit('flaga', a); c.err('curl: option ' + a + ': is unknown'); c.err("curl: try 'curl --help' for more information"); return 2; } else url = a; }
    if (!url) { c.err("curl: try 'curl --help' for more information"); return 2; } const r = U.http(c.m, url); c.sh.ev('http', { url, kod: r.kod || 0 });
    if (r.err) { if (r.err === 28 && (yield { k: 'sleep', ms: 2000, bezKonca: true }) === 'stop') throw CT.PRZERWIJ; const t = { 1: '(1) Protocol "' + r.prot + '" not supported', 3: '(3) URL rejected: Malformed input to a URL function', 6: '(6) Could not resolve host: ' + r.host, 7: '(7) Failed to connect to ' + r.host + ':' + r.port + ' after 2 ms: Could not connect to server', 52: '(52) Empty reply from server', 28: '(28) Failed to connect to ' + r.host + ':' + r.port + ' after 21042 ms: Could not connect to server' }[r.err]; if (!f.s || f.S) c.err('curl: ' + t); return r.err; }
    const n = F.bytes({ os: 'linux' }, r.c), t = f.I ? 'HTTP/1.1 ' + r.kod + ' ' + r.stan + '\nServer: kapiwww/1.4\nDate: ' + new Date(c.env.now()).toUTCString() + '\nContent-Type: text/html\nContent-Length: ' + n + '\nConnection: keep-alive\n\n' : r.c;
    if (f.o) { const b = c.write(f.o, t); if (b) { c.err('curl: (23) Failure writing output to destination'); return 23; } if (!f.s) c.sh.emit('  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n100 ' + String(n).padStart(5) + '  100 ' + String(n).padStart(5) + '    0     0  ' + String(n * 40).padStart(5) + '      0 --:--:-- --:--:-- --:--:-- ' + String(n * 41).padStart(5) + '\n', 'nagl'); } else c.out(t); return 0;
  };
  U.trasa = (m, h) => h.ip === '127.0.0.1' || h.ip === m.net.ip ? [h] : h.ip.startsWith(m.net.ip.replace(/\d+$/, '')) ? [h] : [{ n: null, ip: m.net.gw, zyje: 1, ms: .6 }, { ip: '10.20.0.1', zyje: 1, ms: 4 }, { ip: '198.51.100.9', zyje: 1, ms: 11 }, h];
})(globalThis.CT);
