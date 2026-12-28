/* CappyTerminal – sesja lekcji: migawki, cele, reakcje Kapi, katastrofy i odznaki. Bez dostępu do strony, więc testuje się w Node. */
(function (CT) {
  'use strict';
  const F = CT.FS, MAX = 50;
  CT.nowyPostep = () => ({ wersja: 1, lang: 'pl', ruch: true, skala: 1, lekcje: {}, odznaki: [], wybor: {}, reakcje: {}, katastrofy: 0 });
  CT.zaliczone = (P, os) => { const w = []; for (let i = 1; i <= CT.ile(os); i++) if (P.lekcje[os + '/' + i] && P.lekcje[os + '/' + i].ok) w.push(i); return w; };
  CT.stanDla = (P, os, nr) => ({ wybor: P.wybor[os], wybor11: P.wybor[os + '/11'], zaliczone: CT.zaliczone(P, os), ...(nr === 15 || nr === 30 ? { ziarno: P.ziarno = 1 + Math.floor(Math.random() * 65000) } : {}) });

  class Sesja {
    constructor(P, os, nr, zapis, stan) {
      this.P = P; this.os = os; this.nr = nr; this.lang = P.lang; const st = zapis ? zapis.stan : stan || CT.stanDla(P, os, nr); this.stan = st; this.x = CT.lekcja(os, nr, this.lang, st);
      this.poczatek = CT.maszynaLekcji(this.x, st, zapis && zapis.t0); this.t0 = (zapis && zapis.t0) || F.now(); this.m = zapis ? zapis.m : this.poczatek; this.stos = []; this.hist = zapis ? zapis.hist : []; this.z = zapis ? zapis.z : {}; this.podp = zapis ? zapis.podp : {}; this.koniec = zapis ? !!zapis.koniec : false; this.kom = zapis ? zapis.kom : 0; this.katastrofa = null; this.zrobione = this.x.cele.map((c, i) => this.cel(i));
    }
    zapis() { return { t0: this.t0, stan: this.stan, m: this.m, hist: this.hist.slice(-100), z: this.z, podp: this.podp, koniec: this.koniec, kom: this.kom }; }
    wezel(p) { return F.walk(this.m, CT.sciezka(this.os, p)).node; }
    warunek(w) {
      const [t, a, b] = w, n = typeof a === 'string' && t !== 'widac' && t !== 'widacRe' && t !== 'ping' && t !== 'uzyteRe' ? this.wezel(a) : null;
      switch (t) {
        case 'jest': return !!n && (a.endsWith('/') ? !!n.d : !n.d);
        case 'brak': return !n;
        case 'tresc': return !!n && !n.d && new RegExp(b).test(n.c);
        case 'rozmiar': return !!n && !n.d && F.size(this.m, n) >= b;
        case 'nietkniete': { const q = F.walk(this.poczatek, CT.sciezka(this.os, a)).node; return !!n && !!n.d && q.k.every(x => { const y = F.child(this.m, n, x.n); return y && y.c === x.c; }); }
        case 'wolne': return F.free(this.m) >= a * 1048576;
        case 'fn': return a(this.m);
        default: return !!this.z[this.klucz(w)];
      }
    }
    klucz(w) { return w[0] + ':' + (Array.isArray(w[1]) ? w[1].join(',') : w[1] || ''); }
    cel(i) { return this.x.cele[i].czy.every(w => this.warunek(w)); }
    // Zapamiętuje to, czego nie widać w stanie plików: gdzie stoi uczeń, co się wypisało, jakiej komendy użyto.
    zapamietaj(i) {
      this.x.cele.forEach((c, nr) => {
        if (c.po !== undefined && !this.zrobione[c.po]) return;
        for (const w of c.czy) {
          const k = this.klucz(w); if (this.z[k]) continue; const [t, a] = w; let ok = false;
          if (t === 'w') ok = [this.m.cwd, F.walk(this.m, this.m.cwd).seg].some(s => s.join('/') === CT.sciezka(this.os, a).join('/')) && !(c.po !== undefined && i === null);
          else if (t === 'widac') ok = !!i && i.tekst.includes(a); else if (t === 'widacRe') ok = !!i && new RegExp(a).test(i.tekst);
          else if (t === 'uzyte') ok = !!i && i.zd.some(z => z.typ === 'cmd' && a.includes(z.name) && z.kod === 0); else if (t === 'kom') ok = !!i && i.zd.some(z => z.typ === 'cmd' && a.includes(z.name)); else if (t === 'potok') ok = !!i && i.zd.some(z => z.typ === 'potok') && i.kod === 0;
          else if (t === 'uzyteRe') ok = !!i && i.kod === 0 && new RegExp(a).test(i.linia); else if (t === 'skrypt') ok = !!i && i.zd.some(z => z.typ === 'skrypt');
          else if (t === 'ping') ok = !!i && i.zd.some(z => z.typ === 'ping' && z.n === a && z.zyje); else if (t === 'pingMartwy') ok = !!i && i.zd.some(z => z.typ === 'ping' && !z.zyje && /[a-z]/.test(z.n));
          if (ok) this.z[k] = 1;
        }
        this.zrobione[nr] = this.cel(nr);
      });
    }
    // Generator: przekazuje pytania komend do sterownika, a na końcu zwraca opis tego, co się stało.
    *uruchom(linia, env) {
      const przed = this.m; let tekst = ''; if (linia.trim() && this.hist[this.hist.length - 1] !== linia) this.hist.push(linia); if (!linia.trim()) return { pusto: true, nowe: [], kwestie: [] };
      const e = { now: F.now, lang: this.lang, pytania: true, ...env, hist: this.hist, emit: (t, c) => { if (c !== 'err' && c !== 'sym') tekst += t; env.emit(t, c); } };
      const g = CT.uruchom(this.m, linia, e); let r = g.next(), stop = false;
      while (!r.done) { if (r.value.k === 'oddech') { r = g.next(yield r.value); continue; } if (r.value.k === 'pager' || r.value.k === 'edit') tekst += r.value.t; const o = yield r.value; if (o === 'stop') stop = true; r = g.next(o); }
      const w = r.value; if (w.linia && w.linia !== linia && this.hist[this.hist.length - 1] === linia) this.hist[this.hist.length - 1] = w.linia; if (stop) w.zd.push({ typ: 'stop' }); this.m = w.m; this.kom++;
      if (['root', 'cwd', 'env', 'zm', 'proc', 'svc', 'host', 'disk', 'znak', 'uz', 'grupy', 'zad', 'al'].some(k => w.m[k] !== przed[k])) { this.stos.push({ m: przed, linia }); if (this.stos.length > MAX) this.stos.shift(); }
      const i = { linia, zd: w.zd, kod: w.kod, tekst, os: this.os }, wyn = { kod: w.kod, zd: w.zd, nowe: [], kwestie: [], odznaki: [] };
      const kat = this.szukajKatastrofy(przed, w.zd); if (kat) { this.katastrofa = kat; this.P.katastrofy++; wyn.katastrofa = { ...kat, linia, nr: this.P.katastrofy }; return wyn; }
      const bylo = this.zrobione.slice(); this.zapamietaj(i); this.zapamietaj(null); this.zrobione.forEach((z, nr) => { if (z && !bylo[nr] && !this.x.cele[nr].pilnuj) wyn.nowe.push(nr); });
      this.x.cele.forEach((c, nr) => { if (c.pilnuj && bylo[nr] && !this.zrobione[nr]) wyn.kwestie.push({ t: CT.L(this.lang, 'Ojej, coś, co miało zostać, właśnie zniknęło! Spokojnie, „Cofnij czas” to naprawi.', 'Oh dear, something that was supposed to stay has just vanished! Do not worry, “Rewind time” will fix it.'), mina: 'szok', wazne: 1 }); });
      this.komentuj(i, wyn); if (i.zd.some(z => z.typ === 'potok') && i.kod === 0) this.odznaka('potok', wyn);
      if (!this.koniec && this.x.cele.length && this.zrobione.every(Boolean)) this.zakoncz(wyn); return wyn;
    }
    komentuj(i, wyn) {
      const L = (a, b) => CT.L(this.lang, a, b), gr = i.zd.find(z => z.typ === 'granica'), nz = i.zd.find(z => z.typ === 'nieznana'), bl = i.zd.find(z => z.typ === 'blad');
      const re = CT.REAKCJE.find(r => !this.P.reakcje[r[0]] && r[1](i)); if (re) this.P.reakcje[re[0]] = 1;
      if (gr) {
        const co = gr.co; wyn.kwestie.push({ granica: 1, mina: 'mysli', t: gr.rodzaj === 'zegar' ? L('Zegara wolę nie przestawiać. Raz przestawiłam i mieliśmy dwa wtorki.', 'I would rather not change the clock. I did once and we had two Tuesdays.') : gr.rodzaj === 'skladnia' ? L('Zapisu „' + co + '” jeszcze nie znam. To granica symulatora, nie Twój błąd.', 'I do not know the notation “' + co + '” yet. That is the limit of the simulator, not your mistake.') : L('Opcji „' + co + '” jeszcze nie znam. To granica symulatora, nie Twój błąd: w prawdziwym systemie może działać. Co umiem, pokaże: ', 'I do not know the option “' + co + '” yet. That is the limit of the simulator, not your mistake: it may work in a real system. To see what I know: ') + (this.os !== 'linux' ? (gr.cmd || '') + ' /?' : 'man ' + (gr.cmd || '')) });
      } else if (nz) {
        const o = CT.odpowiednik(this.os, nz.name); if (o) wyn.kwestie.push({ mina: 'mysli', t: L('„' + nz.name + '” to komenda ' + (this.os !== 'linux' ? 'Linuxa' : 'Windowsa') + '. Tutaj spróbuj: ', '“' + nz.name + '” is a ' + (this.os !== 'linux' ? 'Linux' : 'Windows') + ' command. Here try: ') + o });
        else if (!re && CT.istnieje(this.os, nz.name)) wyn.kwestie.push({ granica: 1, mina: 'mysli', t: L('„' + nz.name + '” istnieje w prawdziwym systemie, ale ja go jeszcze nie znam. To granica symulatora, nie Twój błąd.', '“' + nz.name + '” exists in a real system, but I do not know it yet. That is the limit of the simulator, not your mistake.') });
        else if (!re) wyn.kwestie.push({ mina: 'mysli', t: L('Nie ma takiej komendy. Literówka? Listę komend pokaże help.', 'There is no such command. A typo? help shows the list of commands.') });
      } else if (i.zd.some(z => z.typ === 'zlaSciezka')) wyn.kwestie.push({ mina: 'mysli', t: L('Taki program jest, tylko system nie wie, gdzie go szukać. Coś się stało ze zmienną PATH albo z samym plikiem.', 'This program exists, but the system does not know where to look for it. Something happened to PATH or to the file itself.') });
      else if (bl) { const t = CT.tlumacz(bl.t, this.lang); if (t) wyn.kwestie.push({ mina: 'mysli', t, blad: 1 }); }
      if (i.zd.some(z => z.typ === 'archiwum') && !bl) wyn.kwestie.push({ mina: 'mysli', t: L('To archiwum, a nie tekst. W prawdziwym systemie na ekran wysypałyby się krzaczki. Zawartość pokaże: ', 'This is an archive, not text. In a real system the screen would fill with gibberish. To see what is inside: ') + 'tar -tf' });
      if (i.zd.some(z => z.typ === 'haslo') && !this.P.reakcje.haslo) { this.P.reakcje.haslo = 1; wyn.kwestie.push({ mina: 'radosc', t: L('Hasła nie zapisuję nigdzie, pamiętam tylko, że jest. Do symulatora i tak nie wpisuj prawdziwych haseł.', 'I do not store the password anywhere, I only remember that there is one. Still, never type real passwords into a simulator.') }); }
      if (i.zd.some(z => z.typ === 'wielki')) wyn.kwestie.push({ mina: 'mysli', t: L('Ten plik jest ogromny, więc pokazuję tylko początek. W prawdziwym systemie przewijałoby się do jutra.', 'This file is huge, so I only show the beginning. In a real system it would scroll until tomorrow.') });
      if (re && !(this.nr === 8 && re[0] === 'potok')) wyn.kwestie.push({ t: L(re[2], re[3]), mina: re[4] ? re[4].slice(5) : 'radosc' });
    }
    odznaka(id, wyn) { if (!this.P.odznaki.includes(id)) { this.P.odznaki.push(id); wyn.odznaki.push(id); } }
    zakoncz(wyn) {
      this.koniec = true; wyn.koniec = true; const P = this.P, k = this.os + '/' + this.nr, st = P.lekcje[k] || {}, pelne = Object.values(this.podp).filter(n => n >= 3).length;
      P.lekcje[k] = { ok: 1, bez: st.bez || !pelne ? 1 : 0, kom: Math.min(st.kom || Infinity, this.kom) }; wyn.bez = !pelne; if (!pelne) this.odznaka('bez', wyn);
      if (this.x.wybor) { let sa = false; F.each(this.m, this.m.root, [], (y, s) => { if (!y.d && y.n === this.x.wybor.nazwa && !s.includes('kopia_zapasowa') && !s.includes('backup')) sa = true; }); P.wybor[this.os] = sa ? 'uwaznie' : 'skrot'; }
      if (this.nr === 7 && this.stan.wybor === 'skrot') P.wybor[this.os] = 'naprawione'; if (this.nr === 7 && this.stan.wybor === 'uwaznie') this.odznaka('uwaznie', wyn);
      if (this.x.poLekcji) P.wybor[k] = this.x.poLekcji(this.m); if (this.nr === 13 && this.stan.wybor11) P.wybor[this.os + '/11'] = this.stan.wybor11 === 'skrot' ? 'naprawione' : 'uwaznie';
      if (this.nr === 'z') return; if (this.nr === 15) this.odznaka('egzamin', wyn); if (this.nr === 30) this.odznaka('mistrz', wyn); if (this.os === 'dos') { if (CT.zaliczone(P, 'dos').length === CT.ile('dos')) this.odznaka('historia', wyn); return; }
      if (P.lekcje[(this.os === 'linux' ? 'windows/' : 'linux/') + this.nr]?.ok) this.odznaka('oba', wyn); if (CT.zaliczone(P, this.os).filter(n => n <= 10).length === 10) this.odznaka('admin', wyn);
      const p = CT.sciezka(this.os, '~/' + CT.L(this.lang, 'notatki_kapi.txt', 'kapi_notes.txt')), n = F.walk(this.m, p.slice(0, -1)).node; if (n && n.d) { const s = F.walk(this.m, p).node; this.m = F.put(this.m, p, { ...(s && !s.d ? s : { n: p[p.length - 1] }), t: F.now(), c: CT.notatki(this.os, this.lang, CT.zaliczone(P, this.os)) }); }
    }
    szukajKatastrofy(a, zd) {
      const R = CT.REJ[this.os]; if (!zd.some(z => z.typ === 'korzen' || z.typ === 'cmd' && R[z.name] && R[z.name].niszczy) || a.root === this.m.root) return null;
      const w = this.os !== 'linux', sys = this.os === 'dos' ? [['DOS']] : w ? [['Windows']] : [['usr'], ['etc'], ['home']], dom = CT.sciezka(this.os, '~'), da = F.walk(a, dom).node, db = F.walk(this.m, dom).node;
      const liczba = (m, x) => x ? F.files(m, x).length : 0, n1 = liczba(a, da), n2 = liczba(this.m, db), sa = sys.some(s => liczba(this.m, F.walk(this.m, s).node) < liczba(a, F.walk(a, s).node) * .5 && s[0] !== 'home') || !w && !F.walk(this.m, ['home']).node && F.walk(a, ['home']).node;
      if (!sa && !(n1 >= 6 && n1 - n2 >= n1 * .6) && !(da && !db)) return null;
      const zost = new Set(F.files(this.m, this.m.root)), l = []; let b = 0; F.each(a, a.root, [], (x, s) => { if (!x.d && !zost.has(F.str(a, s))) { l.push(F.str(a, s)); b += F.size(a, x); } });
      const mojePrzod = F.str(a, dom); l.sort((x, y) => y.startsWith(mojePrzod) - x.startsWith(mojePrzod)); return { pliki: l, bajty: b, system: !!sa };
    }
    cofnij() { const s = this.stos.pop(); if (!s) return null; this.m = s.m; const bylaKat = !!this.katastrofa; this.katastrofa = null; this.zrobione = this.x.cele.map((c, i) => this.cel(i)); const w = { linia: s.linia, odznaki: [], bylaKat }; if (bylaKat) this.odznaka('powrot', w); return w; }
    podpowiedz() { // kolejny stopień dla pierwszego niezrobionego celu
      const nr = this.zrobione.findIndex((z, i) => !z && !this.x.cele[i].pilnuj); if (nr < 0) return null; const n = Math.min(3, (this.podp[nr] || 0) + 1); this.podp[nr] = n; return this.trescPodp(nr, n);
    }
    trescPodp(nr, n) { const h = this.x.cele[nr].h, L = (a, b) => CT.L(this.lang, a, b); return { nr, n, t: n === 1 ? h[0] : n === 2 ? L('Pomoże komenda: ', 'This command will help: ') : L('Przepisz po kolei:', 'Type this in:'), kod: n === 2 ? [h[1]] : n === 3 ? h[2] : [] }; }
  }
  CT.Sesja = Sesja;

  // Uzupełnianie klawiszem Tab: {od, do_, tekst, lista}
  CT.uzupelnij = (m, linia, kursor) => {
    const przed = linia.slice(0, kursor), w = m.os !== 'linux'; let i = przed.length, cud = false, od = 0; for (let j = 0; j < i; j++) { if (przed[j] === '"') { if (!cud) od = j; cud = !cud; } else if (!cud && /[\s|&;<>]/.test(przed[j]) && przed[j - 1] !== (w ? '' : '\\')) od = j + 1; }
    const surowe = przed.slice(od), slowo = w ? surowe.replace(/"/g, '') : surowe.replace(/"/g, '').replace(/\\(.)/g, '$1'), pierwsze = /(^|[|&;])\s*$/.test(przed.slice(0, od)), k = Math.max(slowo.lastIndexOf('/'), w ? slowo.lastIndexOf('\\') : -1), pre = slowo.slice(0, k + 1), n = slowo.slice(k + 1);
    let lista = []; if (pierwsze && !pre && n) for (const x in CT.REJ[m.os]) if (x.startsWith(w ? n.toLowerCase() : n)) lista.push({ n: x, kom: 1 });
    if (!pierwsze || pre || w) { let sc = pre || '.'; if (!w && /^~(\/|$)/.test(sc)) sc = F.str(m, m.home) + sc.slice(1); const r = F.get(m, sc); if (r.node && r.node.d) for (const x of F.sort(m, r.node.k)) if ((w ? x.n.toLowerCase().startsWith(n.toLowerCase()) : x.n.startsWith(n)) && !(x.h || !w && x.n[0] === '.' && n[0] !== '.')) lista.push({ n: x.n, d: x.d }); }
    lista = lista.map(x => { const t = pre + x.n; return { ...x, tekst: x.kom ? t : w ? (/[ &()]/.test(t) || surowe[0] === '"' ? '"' + t + '"' : t) : surowe[0] === '"' ? '"' + t + (x.d ? '/' : '"') : t.replace(/([ '"()&;*?!$])/g, '\\$1') + (x.d ? '/' : '') }; }); return { od, slowo: surowe, lista, w };
  };
})(globalThis.CT);
