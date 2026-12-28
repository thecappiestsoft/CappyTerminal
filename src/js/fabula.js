/* CappyTerminal – kwestie Kapi: reakcje na komendy, tłumaczenia błędów i raport z katastrofy. */
(function (CT) {
  'use strict';
  // Prawdziwe programy, których symulator nie ma. Tu brak komendy to granica symulatora, a nie literówka.
  const SA = { linux: 'su adduser chgrp zcat rsync htop vim vi apt apt-get yum dnf pacman service wget ssh scp zip unzip awk file whereis locate stat python python3 git tr more dig mount umount fdisk lsblk reboot shutdown watch dir vdir emacs w jobs bg fg nohup let local set dmesg make gcc'.split(' '), windows: 'takeown setx powershell start shutdown reg chkdsk diskpart comp assoc ftype prompt pushd popd choice label subst winget ssh python git wmic route getmac explorer calc gpupdate sfc clip edit runas'.split(' '), dos: 'win fdisk himem qbasic debug backup restore'.split(' ') };
  CT.istnieje = (os, n) => SA[os].includes(n);
  const TAM = { linux: { dir: 'ls', cls: 'clear', copy: 'cp', xcopy: 'cp -r', move: 'mv', ren: 'mv', rename: 'mv', del: 'rm', erase: 'rm', rd: 'rmdir', md: 'mkdir', type: 'cat', findstr: 'grep', ipconfig: 'ip a', notepad: 'nano', ver: 'hostname', systeminfo: 'df', chdir: 'cd', time: 'date', more: 'less', fsutil: 'df', robocopy: 'cp -r', fc: 'diff', mklink: 'ln -s', doskey: 'alias', icacls: 'ls -l', schtasks: 'crontab', attrib: 'chmod' }, windows: { ls: 'dir', clear: 'cls', cp: 'copy', mv: 'move', rm: 'del', cat: 'type', less: 'more', head: 'more', tail: 'type', grep: 'findstr', touch: 'type nul >', pwd: 'cd', ip: 'ipconfig', ifconfig: 'ipconfig', nano: 'notepad', man: 'help', df: 'dir', du: 'dir /s', wc: 'find /c /v ""', uniq: 'sort', history: 'F7', diff: 'fc', ln: 'mklink', alias: 'doskey', crontab: 'schtasks', chmod: 'icacls', chown: 'icacls', useradd: 'net user', passwd: 'net user', groups: 'net localgroup', gzip: 'tar -czf', rsync: 'robocopy' } };
  TAM.dos = { ls: 'dir', clear: 'cls', cp: 'copy', mv: 'move', rm: 'del', cat: 'type', less: 'more', grep: 'find', pwd: 'cd', nano: 'edit', notepad: 'edit', man: 'help', free: 'mem', findstr: 'find', systeminfo: 'mem' };
  delete TAM.windows.history; delete TAM.windows.uniq;
  CT.odpowiednik = (os, n) => Object.hasOwn(TAM[os], n) ? TAM[os][n] : undefined;

  // Tłumaczenia komunikatów: [wzorzec, pl, en]
  const B = [
    [/No space left|not enough space/, 'Na dysku nie ma już miejsca. Trzeba najpierw coś zwolnić.', 'There is no space left on the disk. Something has to go first.'],
    [/syntax error near|was unexpected at this time|syntax of the command is incorrect|unexpected EOF/, 'System nie rozumie zapisu. Czegoś brakuje albo jest o jeden znak za dużo: spacja, cudzysłów, | albo >.', 'The system does not understand the way it is written. Something is missing or there is one character too many: a space, a quote, | or >.'],
    [/Not a directory|directory name is invalid/, 'To jest plik, a nie katalog. Nie da się do niego wejść.', 'This is a file, not a directory. You cannot go inside.'],
    [/missing (file )?operand|missing destination|Usage: grep|Invalid number of parameters|Parameter format not correct|Bad command line|Destination address required/, 'Ta komenda potrzebuje więcej informacji, na przykład nazwy pliku.', 'This command needs more information, for example a file name.'],
    [/omitting directory/, 'cp kopiuje pliki. Żeby skopiować cały katalog, dodaj -r.', 'cp copies files. To copy a whole directory, add -r.'],
    [/cannot remove .*Is a directory/, 'rm usuwa pliki. Do katalogu z zawartością służy rm -r, do pustego rmdir.', 'rm deletes files. Use rm -r for a directory with contents, rmdir for an empty one.'],
    [/Permission denied|Operation not permitted|a password is required/, 'Brak praw. ls -l pokaże, czyj to plik i co komu wolno. Czasem potrzebne jest sudo.', 'No permission. ls -l shows whose file it is and who may do what. Sometimes you need sudo.'],
    [/No such process|process .* not found/, 'Nie ma procesu o tym numerze albo nazwie. Może już się skończył?', 'There is no process with this number or name. Maybe it has already ended?'],
    [/only be terminated forcefully/, 'Ten program nie reaguje na grzeczną prośbę. Zostaje /F.', 'This program does not react to a polite request. /F it is.'],
    [/service.*(not found|invalid|could not be found)|name is invalid/i, 'Nie ma usługi o tej nazwie. Listę pokaże systemctl albo net start.', 'There is no service with this name. systemctl or net start shows the list.'],
    [/Could not resolve/, 'Nikt w sieci nie ma takiej nazwy. Literówka?', 'Nobody on the network has this name. A typo?'], [/Could not connect to server/, 'Komputer jest, ale na tym porcie nikt nie odpowiada. Może usługa nie działa?', 'The computer is there, but nobody answers on this port. Maybe the service is not running?'],
    [/invalid mode/, 'Prawa zapisuje się trzema cyframi, np. 644, albo literami, np. u+x.', 'Permissions are three digits, such as 644, or letters, such as u+x.'], [/Bad command/, 'Nie ma takiej komendy. HELP pokaże listę.', 'There is no such command. HELP shows the list.'],
    [/Access (is )?denied/, 'Odmowa dostępu: to katalog, plik tylko do odczytu albo coś, czego system pilnuje.', 'Access denied: it is a directory, a read-only file or something the system protects.'],
    [/Is a directory|Access (is )?denied/, 'To jest katalog, a ta komenda chce pliku.', 'This is a directory, but the command wants a file.'],
    [/not empty/, 'Ten katalog nie jest pusty, więc system woli go nie ruszać.', 'This directory is not empty, so the system would rather leave it alone.'],
    [/File exists|already exists|duplicate file name/, 'Coś o tej nazwie już tu jest.', 'Something with this name is already here.'],
    [/is not a directory/, 'Gdy przenosisz albo kopiujesz kilka plików, ostatni musi być istniejący katalog.', 'When you move or copy several files, the last name must be an existing directory.'],
    [/too many arguments/, 'Za dużo słów. Jeśli w nazwie jest spacja, weź ją w cudzysłów.', 'Too many words. If the name contains a space, put it in quotes.'],
    [/same file|onto itself/, 'Źródło i cel to ten sam plik.', 'The source and the target are the same file.'],
    [/subdirectory of itself|into itself|cyclic/, 'Nie da się włożyć pudełka do niego samego. Próbowałam.', 'You cannot put a box inside itself. I have tried.'],
    [/paths must precede/, 'Wzorzec z gwiazdką dla find trzeba wziąć w cudzysłów, na przykład "*.txt".', 'With find, put a pattern with a star in quotes, for example "*.txt".'],
    [/Name or service not known|could not find host/, 'Nikt w sieci nie ma takiej nazwy. Literówka?', 'Nobody on the network has this name. A typo?'],
    [/No such file|cannot find the (file|path)|Could Not Find|File Not Found|Cannot (open|access)|File not found/, 'Nie ma tu takiego pliku ani katalogu. Sprawdź nazwę i miejsce, w którym jesteś.', 'There is no such file or directory here. Check the name and the place you are in.'],
    [/drive specified/, 'Ten komputer ma tylko dysk C:.', 'This computer only has a C: drive.'],
    [/being used by another/, 'Nie da się usunąć katalogu, w którym się stoi. Najpierw wyjdź: cd ..', 'You cannot delete the directory you are standing in. Leave it first: cd ..'],
  ];
  CT.tlumacz = (t, lang) => { const x = B.find(b => b[0].test(t)); return x ? CT.L(lang, x[1], x[2]) : null; };

  // Reakcje na ważne chwile; każda pojawia się raz. i: {linia, zd, kod, os, sesja}
  const jest = (i, t, f) => i.zd.some(z => z.typ === t && (!f || f(z))), kom = (i, ...n) => jest(i, 'cmd', z => n.includes(z.name));
  CT.REAKCJE = [
    ['potok', i => jest(i, 'potok') && i.kod === 0, 'O! Jedna komenda podłączona do drugiej?! To jest legalne?!', 'Oh! One command plugged into another?! Is that legal?!', 'mina-wow'],
    ['dopisz', i => jest(i, 'zapis', z => z.dopisz), 'Dwie strzałki, czyli dopisujemy. Jedna by wszystko wyczyściła. Pytaj mnie, skąd wiem.', 'Two arrows, so we are adding. One would wipe everything. Ask me how I know.'],
    ['zapis', i => jest(i, 'zapis', z => !z.dopisz), 'Wynik poszedł do pliku zamiast na ekran. Sprytne! Uwaga: > kasuje to, co w pliku było.', 'The output went to a file instead of the screen. Clever! Careful: > wipes what was in the file.'],
    ['gwiazdka', i => jest(i, 'wzorzec', z => z.n > 0) && i.kod === 0, 'Gwiazdka! Jeden znak zamiast całej listy nazw. A ja mam odciski na łapach.', 'A star! One character instead of a whole list of names. And I have blisters on my paws.', 'mina-wow'],
    ['rm-r', i => i.zd.some(z => z.typ === 'cmd' && (z.name === 'rm' && z.args.some(a => /^-\w*r/i.test(a)) || z.name === 'rmdir' && z.args.some(a => /^\/s$/i.test(a)))) && i.kod === 0, 'Poszło razem z zawartością. Ja przed taką komendą trzy razy sprawdzam ścieżkę. Od niedawna.', 'Gone with everything inside. I check the path three times before a command like that. Since recently.'],
    ['sekret', i => /afraid of the printer|Boję się drukarki/.test(i.tekst), 'Ej! To było ukryte! No dobrze, teraz znasz mój sekret. Drukarka nie może się dowiedzieć.', 'Hey! That was hidden! All right, now you know my secret. The printer must never find out.', 'mina-szok'],
    ['notatki', i => /NOTATKI KAPI|KAPI’S NOTES/.test(i.tekst), 'Czytasz moje notatki? Miło mi. Przy „kablu” narysowałam serduszko.', 'Reading my notes? I am touched. I drew a little heart next to “cable”.'],
    ['help', i => kom(i, 'man', 'help'), 'Zaglądanie do instrukcji to nie wstyd. Wstyd to zasnąć na instrukcji.', 'There is no shame in reading the manual. There is shame in falling asleep on it.'],
    ['prosze', i => /\b(prosz[eę]|please)\b/i.test(i.linia), 'Jak uprzejmie! System tego nie rozumie, ale ja doceniam.', 'So polite! The system does not understand it, but I appreciate it.'],
    ['czesc', i => /^\s*(cze[sś][cć]|hej|hello|hi|siema|kapi)\b/i.test(i.linia), 'Cześć! Mówisz do mnie czy do systemu? On jest trochę sztywny.', 'Hi! Are you talking to me or to the system? It is a bit stiff.'],
    ['sudo', i => /^\s*sudo\b/.test(i.linia), 'sudo daje supermoce. Mnie zabrano je drugiego dnia. Używaj tylko wtedy, gdy naprawdę trzeba.', 'sudo gives you superpowers. Mine were taken away on day two. Use it only when you really have to.'],
    ['vim', i => /^\s*(vim?|emacs)\b/.test(i.linia), 'Mój wujek uruchomił kiedyś vima. Wciąż szuka wyjścia. Weź lepiej ' , 'My uncle once started vim. He is still looking for the exit. Better take '],
    ['exit', i => /^\s*(exit|logout)\b/.test(i.linia), 'Już idziesz? Zostań jeszcze chwilę! Do mapy serwerowni prowadzi przycisk u góry.', 'Leaving already? Stay a bit! The button at the top takes you to the server room map.'],
    ['echo-kapi', i => /^\s*echo\b.*\bkapi\b/i.test(i.linia) && i.kod === 0, 'Echo woła moje imię! Zawsze chciałam mieć echo.', 'The echo is calling my name! I have always wanted an echo.'],
    ['ctrlc', i => jest(i, 'ctrlc') || i.zd.some(z => z.typ === 'stop'), 'Ctrl+C, czyli „dosyć!”. Szkoda, że nie działa na budzik.', 'Ctrl+C means “enough!”. A pity it does not work on alarm clocks.'],
    ['nano', i => jest(i, 'edycja'), 'Zapisane! I nikt nie rozlał herbaty na klawiaturę.', 'Saved! And nobody spilled tea on the keyboard.'],
  ];
  CT.REAKCJE.find(r => r[0] === 'vim')[2] += 'nano albo notepad.'; CT.REAKCJE.find(r => r[0] === 'vim')[3] += 'nano or notepad.';
  CT.KATASTROFA = {
    linux: (lang) => CT.L(lang, 'Współczesny Linux sam powstrzymuje dokładnie „rm -rf /” i pisze: „it is dangerous to operate recursively on \'/\'”. Wersji z gwiazdką, literówki w ścieżce ani katalogu domowego już nie zatrzyma. Kosza nie ma.', 'Modern Linux stops exactly “rm -rf /” and says: “it is dangerous to operate recursively on \'/\'”. It will not stop the version with a star, a typo in the path, or deleting your home directory. There is no bin.'),
    windows: (lang) => CT.L(lang, 'Prawdziwy Windows nie pozwoli sformatować dysku, z którego sam działa, i broni plików systemowych. Twoich plików, pendrive\'a ani dysku D: nie obroni. Komendy del i rmdir omijają Kosz.', 'Real Windows will not let you format the disk it is running from and it protects system files. It will not protect your files, a USB stick or disk D:. The del and rmdir commands skip the Recycle Bin.'),
    rada: (lang) => CT.L(lang, ['Kopia zapasowa na innym dysku.', 'Najpierw wypisz to, co chcesz usunąć: ls albo dir z tym samym wzorcem.', 'Przeczytaj całą ścieżkę, zanim naciśniesz Enter. Jedna spacja robi różnicę.'], ['A backup on another disk.', 'First list what you want to delete: ls or dir with the same pattern.', 'Read the whole path before you press Enter. One space makes a difference.']),
    kapi: (lang, n) => CT.L(lang, ['Oddycham. Oddycham. Śniło mi się, że wszystko zniknęło. Czekaj… to nie był sen?', 'Druga katastrofa! Ja miałam pierwszego dnia cztery, więc spokojnie.', 'Wiesz co, zaczynam lubić ten dźwięk ciszy.'], ['I am breathing. I am breathing. I dreamt that everything was gone. Wait… it was not a dream?', 'Disaster number two! I had four on my first day, so do not worry.', 'You know what, I am starting to like this sound of silence.'])[Math.min(n, 2)],
  };
  CT.ODZNAKI = {
    potok: ['|', 'Pierwszy potok', 'First pipe', 'Połącz dwie komendy znakiem |', 'Connect two commands with |'], bez: ['!', 'Bez ściągania', 'No peeking', 'Ukończ lekcję bez gotowych poleceń', 'Finish a lesson without ready-made commands'], powrot: ['↺', 'Katastrofa i powrót', 'Disaster and back', 'Zepsuj wszystko i cofnij czas', 'Break everything and rewind time'],
    mistrz: ['★', 'Mistrzostwo serwerowni', 'Master of the server room', 'Zdaj wielki egzamin (lekcja 30)', 'Pass the big exam (lesson 30)'], uwaznie: ['¿', 'Najpierw patrzę', 'Look first', 'Zauważ coś cennego wśród śmieci', 'Notice something precious among the rubbish'], oba: ['⇄', 'Dwa języki', 'Two languages', 'Ukończ tę samą lekcję w obu systemach', 'Finish the same lesson in both systems'], egzamin: ['✓', 'Dyplom administratora', 'Administrator’s diploma', 'Zdaj egzamin Kapi', 'Pass Kapi’s exam'], historia: ['8.3', 'Rok 1991', 'The year 1991', 'Ukończ trzy lekcje retro DOS', 'Finish the three retro DOS lessons'], admin: ['#', 'Administrator Kapibarowa', 'Administrator of Kapibarowo', 'Ukończ lekcje 1–10 jednej ścieżki', 'Finish lessons 1–10 of one track'],
  };
})(globalThis.CT);
