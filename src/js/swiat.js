/* CappyTerminal – serwer Kapibarowo: wspólna baza maszyny, na której stoją lekcje i piaskownica. */
(function (CT) {
  'use strict';
  const F = CT.FS, G = 1048576; // GiB w KiB
  // „~/a/b” to katalog domowy Kapi, „@/a” to katalog serwerowni, „/a” to korzeń dysku. Kończący / oznacza katalog.
  CT.sciezka = (os, p) => {
    if (os === 'dos') return (p[0] === '~' ? ['KAPI'] : p[0] === '@' ? ['SERWER'] : []).concat(p.replace(/^[~@]/, '').split('/').filter(Boolean).map(F.n83));
    const w = os !== 'linux', r = p[0] === '~' ? (w ? ['Users', 'Kapi'] : ['home', 'kapi']) : p[0] === '@' ? (w ? ['Kapibarowo'] : ['srv', 'kapibarowo']) : [];
    return r.concat(p.replace(/^[~@]/, '').split('/').filter(Boolean));
  };
  CT.napis = (os, p) => { const s = CT.sciezka(os, p); return os !== 'linux' ? 'C:\\' + s.join('\\') : (p[0] === '~' ? '~' + p.slice(1) : '/' + s.join('/')); };
  // pliki: {'~/a.txt': 'treść' | {c, v, h, dni}, '~/kat/': null}
  CT.dopliki = (m, pliki, t0) => {
    let i = 0; for (const p in pliki) {
      const x = pliki[p], seg = CT.sciezka(m.os, p), t = t0 - (x && x.dni !== undefined ? x.dni : 3 + (i++ * 7) % 40) * 864e5 - (i * 37 % 600) * 6e4;
      for (let j = 1; j < seg.length; j++) if (!F.walk(m, seg.slice(0, j)).node) m = F.put(m, seg.slice(0, j), F.dir(seg[j - 1], [], t), t);
      const n = seg[seg.length - 1]; if (p.endsWith('/')) { if (!F.walk(m, seg).node) m = F.put(m, seg, F.dir(n, [], t), t); if (x && (x.m !== undefined || x.o)) m = F.put(m, seg, { ...F.walk(m, seg).node, ...(x.m !== undefined ? { m: x.m } : {}), ...(x.o ? { o: x.o, g: x.g || x.o } : {}) }, t); continue; }
      const o = typeof x === 'string' ? { c: x } : x; m = F.put(m, seg, F.file(n, o.c, t, { ...(o.v ? { v: o.v } : {}), ...(o.h ? { h: 1 } : {}), ...(o.r ? { r: 1 } : {}), ...(o.m !== undefined ? { m: o.m } : {}), ...(o.o ? { o: o.o, g: o.g || o.o } : {}) }), t);
    } return m;
  };
  CT.maszyna = (os, o) => {
    o = o || {}; const w = os !== 'linux', dos = os === 'dos', t0 = o.t0 || F.now();
    let m = { os, user: w ? 'Kapi' : 'kapi', host: w ? 'KAPIBAROWO' : 'kapibarowo', root: F.dir(w ? 'C:' : '', [], t0 - 90 * 864e5), cwd: [], home: CT.sciezka(os, '~'), prev: null, kod: 0, ver: 'Microsoft Windows [Version 10.0.26100.4652]',
      disk: { size: dos ? 212 * 1024 : 50 * G, base: dos ? 0 : Math.round(11.6 * G), label: 'SERWER', serial: 'CAB1-BA7A', ...(o.disk || {}) },
      net: { ip: '192.168.7.10', mask: '255.255.255.0', gw: '192.168.7.1', brd: '192.168.7.255', mac: '02:ca:b1:ba:7a:10', hosts: o.hosts || [{ n: 'brama', ip: '192.168.7.1', zyje: 1, ms: .6 }, { n: w ? 'KAPIBAROWO' : 'kapibarowo', ip: '192.168.7.10', zyje: 1, ms: .05 }] } };
    m.start = t0 - 3 * 864e5 - 8e6; m.uz = { root: { id: 0, gr: ['root'] }, kapi: { id: 1000, gr: ['kapi', 'sudo'] }, 'www-data': { id: 33, gr: ['www-data'] }, postgres: { id: 114, gr: ['postgres'] }, ...(o.uz || {}) };
    m.zal = w ? [] : [{ u: 'kapi', tty: 'pts/0', skad: '192.168.7.21', t: t0 - 12e5, teraz: 1 }, ...(o.zal || []).map(z => ({ ...z, t: t0 - z.temu * 6e4 })), { u: 'kapi', tty: 'pts/0', skad: '192.168.7.21', t: t0 - 13e7, min: 47 }];
    const st = 72 * 60 + 130, P = (pid, pp, u, n, cmd, cpu, mem, tty, stt, min, x) => ({ pid, pp, u, n, cmd, cpu, mem, tty, st: stt, min, ...x }), S = (n, opis, x) => ({ n, opis, on: 1, wl: 1, log: [[m.start + 4000, 'Started ' + opis + '.']], ...x });
    m.proc = w ? [P(4, 0, 'SYSTEM', 'System', '', .1, .1, '', '', st), P(612, 4, 'SYSTEM', 'csrss.exe', '', 0, 5, '', '', st), P(728, 4, 'SYSTEM', 'services.exe', '', 0, 9, '', '', st), P(1204, 728, 'SYSTEM', 'spoolsv.exe', '', 0, 11, '', '', st, { usl: 'Spooler' }), P(1716, 728, 'SYSTEM', 'kapiwww.exe', '', .3, 24, '', '', st, { usl: 'KapiWWW' }), P(1840, 728, 'SYSTEM', 'kapibaza.exe', '', .4, 96, '', '', st, { usl: 'KapiBaza' }), P(3320, 612, 'Kapi', 'explorer.exe', '', .2, 88, '', '', 20), P(4408, 3320, 'Kapi', 'cmd.exe', '', 0, 4, '', '', 20)]
      : [P(1, 0, 'root', 'systemd', '/sbin/init', 0, 12, '?', 'Ss', st), P(412, 1, 'root', 'systemd-journal', '/lib/systemd/systemd-journald', 0, 18, '?', 'Ss', st), P(611, 1, 'root', 'cron', '/usr/sbin/cron -f', 0, 3, '?', 'Ss', st, { usl: 'cron' }), P(655, 1, 'root', 'sshd', 'sshd: /usr/sbin/sshd -D [listener]', 0, 9, '?', 'Ss', st, { usl: 'ssh' }), P(702, 1, 'www-data', 'nginx', 'nginx: master process /usr/sbin/nginx', .3, 14, '?', 'Ss', st, { usl: 'nginx' }), P(731, 1, 'postgres', 'postgres', '/usr/lib/postgresql/bin/postgres', .4, 96, '?', 'Ss', st, { usl: 'postgresql' }), P(1198, 655, 'kapi', 'sshd', 'sshd: kapi@pts/0', 0, 8, '?', 'S', 20), P(1204, 1198, 'kapi', 'bash', '-bash', 0, 5, 'pts/0', 'Ss', 20)];
    m.svc = w ? [S('Spooler', 'Print Spooler', { proc: { n: 'spoolsv.exe', u: 'SYSTEM', cmd: '' } }), S('KapiWWW', 'Kapi WWW', { port: 80, www: '@/www', wym: [{ p: '@/www/www.ini', re: '^port=80\\s*$', t: 'invalid port in C:\\Kapibarowo\\www\\www.ini' }], proc: { n: 'kapiwww.exe', u: 'SYSTEM', cmd: '', mem: 24 } }), S('KapiBaza', 'Kapi Baza', { port: 5432, proc: { n: 'kapibaza.exe', u: 'SYSTEM', cmd: '', mem: 96 } })]
      : [S('cron', 'Regular background program processing daemon', { proc: { n: 'cron', cmd: '/usr/sbin/cron -f' } }), S('nginx', 'A high performance web server', { port: 80, www: '@/www', wym: [{ p: '/etc/nginx/nginx.conf', re: '^\\s*listen\\s+80;', t: 'nginx: [emerg] invalid port in "listen" directive in /etc/nginx/nginx.conf' }], proc: { n: 'nginx', u: 'www-data', cmd: 'nginx: master process /usr/sbin/nginx', mem: 14 } }), S('postgresql', 'PostgreSQL database server', { port: 5432, adr: '127.0.0.1', proc: { n: 'postgres', u: 'postgres', cmd: '/usr/lib/postgresql/bin/postgres', mem: 96 } }), S('ssh', 'OpenBSD Secure Shell server', { port: 22, proc: { n: 'sshd', cmd: 'sshd: /usr/sbin/sshd -D [listener]' } })];
    if (dos) { m.proc = []; m.svc = []; m.znak = '$p$g'; }
    if (o.proc) m.proc = m.proc.concat(o.proc.map(p => ({ cpu: 0, mem: 5, tty: w ? '' : '?', st: 'S', min: 30, pp: 1, u: w ? 'Kapi' : 'kapi', cmd: p.n, ...p })));
    m.env = dos ? { COMSPEC: 'C:\\COMMAND.COM', PATH: 'C:\\DOS' } : w ? { USERNAME: 'Kapi', COMPUTERNAME: 'KAPIBAROWO', USERPROFILE: 'C:\\Users\\Kapi', HOMEDRIVE: 'C:', HOMEPATH: '\\Users\\Kapi', SystemRoot: 'C:\\Windows', PATH: 'C:\\Windows\\System32;C:\\Windows' } : { HOME: '/home/kapi', USER: 'kapi', PATH: '/usr/local/bin:/usr/bin:/bin', SHELL: '/bin/bash', LANG: 'C.UTF-8' };
    const b = {}, R = CT.REJ[os]; let i = 0;
    if (os === 'dos') CT.swiatDos(b); else if (w) { for (const n in R) if (!R[n].wbud) b['/Windows/System32/' + n + (n === 'more' || n === 'format' || n === 'tree' ? '.com' : '.exe')] = { c: '', v: 20480 + (i++ * 7919) % 90000, dni: 60 }; b['/Windows/System32/drivers/etc/hosts'] = '127.0.0.1 localhost\n'; b['/Windows/explorer.exe'] = { c: '', v: 5241856, dni: 60 }; b['/Program Files/Kapibara Office/kapibara.exe'] = { c: '', v: 1048576, dni: 50 }; b['/Users/Public/'] = null; b['/Windows/Logs/KapiWWW.log'] = 'INFO started\n'; b['@/www/index.html'] = '<h1>Kapibarowo</h1>\n'; b['@/www/www.ini'] = 'port=80\n'; }
    else { for (const n in R) if (!R[n].wbud) b['/usr/bin/' + n] = { c: '', v: 30720 + (i++ * 7919) % 90000, dni: 60 }; b['/etc/hostname'] = 'kapibarowo\n'; b['/etc/hosts'] = '127.0.0.1 localhost\n' + m.net.hosts.map(h => h.ip + ' ' + h.n + '\n').join(''); b['/etc/passwd'] = 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\npostgres:x:114:114:PostgreSQL:/var/lib/postgresql:/bin/bash\nkapi:x:1000:1000:Kapi:/home/kapi:/bin/bash\n'; b['/etc/shadow'] = { c: 'root:!:20450:0:99999:7:::\nkapi:!:20450:0:99999:7:::\n', m: 0o640 }; b['/etc/nginx/nginx.conf'] = 'server {\n    listen 80;\n    root /srv/kapibarowo/www;\n}\n'; b['@/www/index.html'] = '<h1>Kapibarowo</h1>\n'; b['/dev/null'] = ''; b['/tmp/'] = null; b['/root/'] = null; b['/var/log/syslog'] = 'kapibarowo kernel: ok\n'; }
    m = CT.dopliki(m, b, t0); m = CT.dopliki(m, { '~/': null, '@/': null, ...(o.pliki || {}) }, t0); m.cwd = CT.sciezka(os, o.cwd || '~'); return o.po ? o.po(m) : m;
  };
  CT.prompt = m => { if (m.os === 'dos') return CT.znakDos(m); if (m.os !== 'linux') return F.str(m, m.cwd) + '>'; const h = m.home.join('/'), c = m.cwd.join('/'); return { u: m.user + '@' + m.host, p: c === h ? '~' : c.startsWith(h + '/') ? '~' + c.slice(h.length) : '/' + c }; };
})(globalThis.CT);
