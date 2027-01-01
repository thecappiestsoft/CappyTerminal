/* CappyTerminal – okno terminala: wypisywanie, wiersz poleceń, historia, Tab, less, nano i Notatnik, pasek klawiszy na telefon. */
(function (CT) {
  'use strict';
  const U = CT.UI, { h, L } = U, GOTOWE = 'gotowe';
  class Terminal {
    // o: {sesja(), poKomendzie(wyn, linia), pisze(tekst), dotyk}
    constructor(o) {
      this.o = o; this.stan = GOTOWE; this.kolejka = []; this.hi = null; this.buf = ''; this.tab = null; this.escTab = false; this.koniecTxt = '';
      this.log = h('div.t-log'); this.znak = h('span.t-znak'); this.pole = h('textarea.t-pole', { rows: 1, 'aria-label': L('Wiersz poleceń. Tab uzupełnia nazwę, Esc i potem Tab wychodzi z pola.', 'Command line. Tab completes a name, Esc and then Tab leaves the field.'), autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' });
      this.wiersz = h('div.t-wiersz', {}, this.znak, this.pole); this.ekran = h('div.t-ekran', { tabindex: -1 }, this.log, this.wiersz); this.info = h('div.t-info', { hidden: true }); this.el = h('div.terminal', {}, this.ekran, this.info);
      this.miara = h('span.t-miara', { 'aria-hidden': 'true' }, '0'.repeat(50)); this.ekran.append(this.miara);
      this.pole.addEventListener('keydown', e => this.klawisz(e)); this.pole.addEventListener('beforeinput', e => { if (e.inputType === 'insertLineBreak' || e.inputType === 'insertParagraph') { e.preventDefault(); this.enter(); } }); this.pole.addEventListener('input', () => { this.tab = null; if (this.stan === 'key') { const z = this.pole.value; this.pole.value = ''; if (z) this.klucz(z[0]); return; } this.popraw(); this.dopasuj(); this.o.pisze(this.tajne ? '' : this.pole.value); });
      this.pole.addEventListener('paste', e => { const t = (e.clipboardData || { getData: () => '' }).getData('text').replace(/\r/g, ''); if (!t.includes('\n')) return; e.preventDefault(); const l = t.split('\n'), ost = l.pop(); this.wstaw(l.shift()); this.kolejka.push(...l); this.reszta = ost; this.enter(); });
      this.ekran.addEventListener('mouseup', () => { if (!String(getSelection())) this.skup(); }); this.wznow();
    }
    get m() { return this.o.sesja().m; }
    wymiary() { const r = this.miara.getBoundingClientRect(), z = r.width / 50 || 8, s = getComputedStyle(this.ekran), wys = parseFloat(getComputedStyle(this.log).lineHeight) || 18; return this.m.os === 'dos' && !(U.telefon() && this.ekran.clientWidth < 560) ? { cols: 80, rows: 25 } : { cols: Math.max(20, Math.floor((this.ekran.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / z)), rows: Math.max(6, Math.floor(this.ekran.clientHeight / wys)) }; }
    // ---- wypisywanie
    pisz(t, kl) { if (!t) return; const o = this.log.lastChild; if (o && o.nodeName === 'SPAN' && o.className === (kl ? 'k-' + kl : '') && o.textContent.length < 20000) o.append(t); else this.log.append(h('span', kl ? { class: 'k-' + kl } : {}, t)); this.koniecTxt = (this.koniecTxt + t).slice(-4000); }
    przytnij() { while (this.log.childNodes.length > 5000 || this.log.textContent.length > 300000) { if (this.log.childNodes.length < 2) break; for (let i = 0; i < 200 && this.log.childNodes.length > 1; i++) this.log.firstChild.remove(); } }
    wDol() { this.ekran.scrollTop = this.ekran.scrollHeight; }
    czysc() { this.log.textContent = ''; this.koniecTxt = ''; }
    znakZachety() { const p = CT.prompt(this.m); if (typeof p === 'string') return [[p, 'pr-w']]; return [[p.u, 'pr-u' + (this.m.user === 'root' ? ' pr-r' : '')], [':', ''], [p.p, 'pr-p'], [this.m.user === 'root' ? '# ' : '$ ', '']]; }
    // wpisywanie zaczyna się zaraz za znakiem zachęty; długi znak zachęty zawija się na krawędzi jak w prawdziwym terminalu
    ustawZnak(cz) { this.zn = cz; this.znak.replaceChildren(...cz.map(([t, k]) => h('span', k ? { class: k } : {}, t))); const st = getComputedStyle(this.ekran), kol = Math.max(1, Math.floor((this.ekran.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)) / (this.miara.getBoundingClientRect().width / 50 || 8) + .01)), dl = cz.map(c => c[0]).join('').split('\n').map(x => [...x].length), ost = dl.pop(); this.wiersz.style.setProperty('--wciecie', ost % kol + 'ch'); this.wiersz.style.setProperty('--gora', dl.reduce((a, n) => a + Math.max(1, Math.ceil(n / kol)), Math.floor(ost / kol)) + 'lh'); this.dopasuj(); }
    dopasuj() { this.pole.style.height = 'auto'; this.pole.style.height = this.pole.scrollHeight + 'px'; if (this.ekran.scrollHeight - this.ekran.scrollTop - this.ekran.clientHeight < 60) this.wDol(); }
    utrwal(t) { for (const [x, k] of this.zn || []) this.pisz(x, k); this.pisz(t + '\n', 'wpis'); }
    wstep(linie) { for (const l of linie) this.pisz(l + '\n'); }
    komunikat(t) { this.pisz('[CappyTerminal] ' + t + '\n', 'sym'); this.wDol(); }
    // ---- stany: gotowe, line, stdin, key, sleep, bieg, zamek
    // cappy-a11y v1: wypisany dotąd tekst dla czytnika ekranu, zanim komenda o coś zapyta albo się skończy
    glos() { const t = this.koniecTxt.trim(); this.koniecTxt = ''; if (t) { this.mowil = true; U.powiedz(t.slice(-600)); } }
    pokazInfo(t, prz) { this.info.hidden = !t; this.info.replaceChildren(); if (t) this.info.append(h('span', {}, t), ...(prz || []).map(([n, f]) => h('button', { type: 'button', onpointerdown: e => e.preventDefault(), onclick: () => { f(); this.skup(); } }, n))); }
    wznow() { this.stan = GOTOWE; if (this.ekran.tabIndex === 0) { this.ekran.tabIndex = -1; this.ekran.removeAttribute('role'); this.ekran.removeAttribute('aria-label'); } this.pokazInfo(null); this.wiersz.hidden = false; this.ustawZnak(this.znakZachety()); this.wDol(); if (this.kolejka.length) { const l = this.kolejka.shift(); setTimeout(() => { if (this.stan === GOTOWE) { this.pole.value = l; this.enter(); } }, 60); } else if (this.reszta) { this.pole.value = this.reszta; this.reszta = ''; this.dopasuj(); } }
    zamknij(t) { const a = document.activeElement, m = this.el.closest('main'); if (m && this.wiersz.contains(a)) m.focus({ preventScroll: true }); this.ekran.tabIndex = 0; this.ekran.setAttribute('role', 'group'); this.ekran.setAttribute('aria-label', L('Zapis terminala', 'Terminal log')); if (t) U.powiedz(t, true); this.stan = 'zamek'; this.wiersz.hidden = true; this.pokazInfo(t); this.przerwanie = true; if (this.res) { const r = this.res; this.res = null; r(null); } }
    wyczyscPole() { this.pole.value = ''; this.hi = null; this.tab = null; this.dopasuj(); this.o.pisze(''); }
    popraw() { if (/[“”„‘’—\u00a0]/.test(this.pole.value)) { const k = this.pole.selectionStart, a = this.pole.value; const b = a.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--').replace(/\u00a0/g, ' '); this.pole.value = b; const d = b.length - a.length; this.pole.setSelectionRange(k + d, k + d); } }
    enter() {
      const t = this.pole.value; if (this.stan === GOTOWE) { this.utrwal(t); this.wyczyscPole(); this.uruchom(t); }
      else if (this.stan === 'line') { this.utrwal(this.tajne ? '' : t); this.jawnie(); this.wyczyscPole(); this.oddaj(t); } else if (this.stan === 'stdin') { this.utrwal(t); this.wyczyscPole(); if (this.m.os !== 'linux' && /^(\^Z|\x1a)$/i.test(t)) return this.oddaj(this.we); this.we += t + '\n'; this.wDol(); this.nastepnyStdin(); } else if (this.stan === 'key') this.klucz('Enter');
    }
    jawnie() { this.tajne = false; this.pole.classList.remove('tajne'); }
    nastepnyStdin() { if (this.stan === 'stdin' && this.kolejka.length) { this.pole.value = this.kolejka.shift(); this.enter(); } }
    oddaj(v) { const r = this.res; if (!r) return; this.res = null; this.stan = 'bieg'; this.pokazInfo(null); r(v); }
    klucz(z) { this.oddaj(z); }
    przerwij() {
      this.kolejka = []; this.reszta = ''; if (this.stan === GOTOWE) { this.utrwal(this.pole.value + '^C'); this.wyczyscPole(); if (this.m.os !== 'linux') this.pisz('\n'); this.wznow(); return; }
      if (this.stan === 'zamek') return; if (this.res) { if (this.stan === 'line' || this.stan === 'stdin') { for (const [x, k] of this.zn) this.pisz(x, k); this.pisz(this.tajne ? '' : this.pole.value, 'wpis'); this.wyczyscPole(); this.jawnie(); } this.oddaj(this.stan === 'sleep' ? 'stop' : null); } else this.przerwanie = true;
    }
    async uruchom(linia) {
      const s = this.o.sesja(), W = this.wymiary(); if (!linia.trim()) { if (s.os !== 'linux') this.pisz('\n'); this.wznow(); return; }
      this.mial = document.activeElement === this.pole; this.stan = 'bieg'; this.przerwanie = false; this.wiersz.hidden = true; this.koniecTxt = ''; this.mowil = this.mowilCzekam = false; this.o.start && this.o.start(linia); let r; const g = s.uruchom(linia, { emit: (t, c) => this.pisz(t, c), cols: W.cols, rows: W.rows, czysc: () => this.czysc() });
      try { r = g.next(); while (!r.done) { const o = await this.pytanie(r.value); r = g.next(o); } } catch (e) { console.error(e); this.komunikat(L('Coś się zacięło w symulatorze. To nie Twoja wina. „Cofnij czas” działa dalej.', 'Something jammed in the simulator. It is not your fault. “Rewind time” still works.')); r = { value: { nowe: [], kwestie: [], odznaki: [], zd: [], kod: 1 } }; }
      if (s !== this.o.sesja()) return; if (s.os !== 'linux' && !r.value.pusto && !r.value.katastrofa) this.pisz('\n'); this.przytnij(); this.glos(); if (!this.mowil) U.powiedz(L('Gotowe, bez komunikatu.', 'Done, no message.'));
      if (this.stan === 'zamek') { this.o.poKomendzie(r.value, linia); return; } this.wznow(); if (this.mial && (!document.activeElement || document.activeElement === document.body)) this.skup(); this.o.poKomendzie(r.value, linia);
    }
    async pytanie(y) {
      if (y.k === 'oddech') { await U.czekaj(0); return this.przerwanie ? 'stop' : undefined; } if (this.przerwanie && y.k !== 'sleep') { this.przerwanie = false; return null; }
      const czek = st => new Promise(r => { this.res = r; this.stan = st; }); this.wDol();
      if (y.k === 'sleep') { if (this.przerwanie) return 'stop'; if (y.bezKonca && !this.mowilCzekam) { this.mowilCzekam = true; U.powiedz(L('Ta komenda działa, dopóki jej nie przerwiesz: Ctrl+C.', 'This command keeps running until you stop it: Ctrl+C.')); } this.wiersz.hidden = false; this.ustawZnak([]); this.pokazInfo(y.bezKonca ? L('Ta komenda działa, dopóki jej nie przerwiesz.', 'This command keeps running until you stop it.') : L('Czekam…', 'Waiting…'), [['Ctrl+C', () => this.przerwij()]]); const p = czek('sleep'), t = setTimeout(() => this.oddaj(undefined), Math.min(y.ms, 60000)); const o = await p; clearTimeout(t); this.wiersz.hidden = true; this.pokazInfo(null); return o; }
      if (y.k === 'pager') { await this.pager(y); return undefined; } if (y.k === 'edit') { await this.edytor(y); return undefined; }
      this.glos(); U.powiedz([y.p, y.k === 'key' ? L('Czekam na dowolny klawisz.', 'Waiting for any key.') : y.k === 'stdin' ? L('Komenda czeka na tekst z klawiatury.', 'The command is waiting for text from the keyboard.') : y.ukryte ? L('Haseł nie widać podczas pisania. To symulator: wpisz cokolwiek, ale nie prawdziwe hasło.', 'Passwords stay invisible while you type. This is a simulator: type anything, but not a real password.') : y.dalszy ? L('Polecenie jest niepełne. Dopisz resztę albo przerwij.', 'The command is incomplete. Type the rest or stop.') : ''].filter(Boolean).join(' '));
      this.wiersz.hidden = false; this.ustawZnak(y.p ? [[y.p, '']] : []); let o;
      if (y.k === 'key') { const p = czek('key'); this.skup(); this.pokazInfo(L('Czekam na dowolny klawisz.', 'Waiting for any key.'), [[L('Dalej', 'Continue'), () => this.klucz(' ')], ['Ctrl+C', () => this.przerwij()]]); o = await p; for (const [x, k] of this.zn) this.pisz(/-- More/.test(x) ? '' : x, k); if (/-- More/.test(y.p)) this.pisz(''); }
      else if (y.k === 'stdin') { this.we = ''; const p = czek('stdin'); this.pokazInfo(L('Komenda czeka na tekst z klawiatury.', 'The command is waiting for text from the keyboard.'), [[this.m.os === 'linux' ? 'Ctrl+D ' + L('kończy', 'ends') : 'Ctrl+Z ' + L('kończy', 'ends'), () => this.koniecDanych()], ['Ctrl+C', () => this.przerwij()]]); this.skup(); this.nastepnyStdin(); o = await p; }
      else { const p = czek('line'); this.tajne = !!y.ukryte; this.pole.classList.toggle('tajne', this.tajne); this.pokazInfo(y.ukryte ? L('Haseł nie widać podczas pisania. To symulator: wpisz cokolwiek, ale nie prawdziwe hasło.', 'Passwords stay invisible while you type. This is a simulator: type anything, but not a real password.') : y.dalszy ? L('Polecenie jest niepełne. Dopisz resztę albo przerwij.', 'The command is incomplete. Type the rest or stop.') : null, y.dalszy ? [['Ctrl+C', () => this.przerwij()]] : []); this.skup(); if (this.kolejka.length) { this.pole.value = this.kolejka.shift(); setTimeout(() => this.enter(), 0); } o = await p; }
      this.wiersz.hidden = true; return o;
    }
    koniecDanych() { if (this.stan !== 'stdin') return; if (this.pole.value) { this.utrwal(this.pole.value); this.we += this.pole.value; this.wyczyscPole(); } if (this.m.os !== 'linux') this.pisz('^Z\n'); this.oddaj(this.we); }
    wstaw(t) { const p = this.pole, a = p.selectionStart, b = p.selectionEnd; p.value = p.value.slice(0, a) + t + p.value.slice(b); p.setSelectionRange(a + t.length, a + t.length); this.tab = null; this.popraw(); this.dopasuj(); this.o.pisze(this.tajne ? '' : p.value); }
    wpisz(t) { if (this.stan !== GOTOWE) return false; this.pole.value = t; this.pole.setSelectionRange(t.length, t.length); this.dopasuj(); this.o.pisze(this.tajne ? '' : t); this.skup(); return true; }
    skup() { if (this.stan === 'zamek') return; const f = this.el.querySelector('.nakladka [data-skup]'); (f || this.pole).focus({ preventScroll: true }); }
    historia(d) { const H = this.o.sesja().hist; if (!H.length || this.stan !== GOTOWE) return; if (this.hi === null) { this.szkic = this.pole.value; this.hi = H.length; } const n = Math.max(0, Math.min(H.length, this.hi + d)); if (n === this.hi) return; this.hi = n; const t = n === H.length ? this.szkic : H[n]; this.pole.value = t; this.pole.setSelectionRange(t.length, t.length); this.dopasuj(); this.o.pisze(this.tajne ? '' : t); U.powiedz(t || L('pusty wiersz', 'empty line')); }
    klawisz(e) {
      if (e.isComposing) return; const c = e.ctrlKey && !e.altKey && !e.metaKey, z = e.key.toLowerCase(), lin = this.m.os === 'linux';
      if (this.stan === 'key' && !['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'Escape', 'AltGraph'].includes(e.key) && !(c && z === 'c')) { e.preventDefault(); this.klucz(e.key); return; }
      if (e.key === 'Escape') { this.escTab = true; U.powiedz(L('Teraz Tab wyjdzie z terminala.', 'Now Tab leaves the terminal.')); if (!lin && this.stan === GOTOWE && this.pole.value) this.wyczyscPole(); return; }
      if (e.key === 'Tab') { if (this.escTab || e.shiftKey || this.stan !== GOTOWE || !this.pole.value) { this.escTab = false; if (this.tab === null || this.stan !== GOTOWE || !this.pole.value) return; } e.preventDefault(); this.uzupelnij(e.shiftKey ? -1 : 1); return; } if (!['Shift', 'Control', 'Alt'].includes(e.key)) { this.escTab = false; }
      if (e.key === 'Enter') { e.preventDefault(); this.enter(); } else if (e.key === 'ArrowUp') { e.preventDefault(); this.historia(-1); } else if (e.key === 'ArrowDown') { e.preventDefault(); this.historia(1); }
      else if (e.key === 'PageUp' || e.key === 'PageDown') { e.preventDefault(); this.ekran.scrollBy({ top: (e.key === 'PageUp' ? -1 : 1) * this.ekran.clientHeight * .85 }); }
      else if (c && z === 'c') { if (this.pole.selectionStart !== this.pole.selectionEnd || String(getSelection())) return; e.preventDefault(); this.przerwij(); } else if (c && z === 'l') { e.preventDefault(); if (this.stan === GOTOWE) { this.czysc(); this.dopasuj(); } }
      else if (c && z === 'd' && lin) { e.preventDefault(); this.koniecDanych(); } else if (c && z === 'z' && !lin && this.stan === 'stdin') { e.preventDefault(); this.koniecDanych(); } else if (c && z === 'u' && lin) { e.preventDefault(); const k = this.pole.selectionStart; this.pole.value = this.pole.value.slice(k); this.pole.setSelectionRange(0, 0); this.dopasuj(); this.o.pisze(this.tajne ? '' : this.pole.value); }
      else if (c && z === 'k' && lin) { e.preventDefault(); this.pole.value = this.pole.value.slice(0, this.pole.selectionStart); this.o.pisze(this.tajne ? '' : this.pole.value); } else if (c && z === 'e' && lin) { e.preventDefault(); const n = this.pole.value.length; this.pole.setSelectionRange(n, n); } else if (c && z === 'a' && lin) { e.preventDefault(); this.pole.setSelectionRange(0, 0); }
    }
    uzupelnij(kier) {
      if (this.stan !== GOTOWE) return; const p = this.pole;
      if (this.tab && this.tab.w) { const T = this.tab; T.i = (T.i + kier + T.lista.length) % T.lista.length; const t = T.lista[T.i].tekst; p.value = T.przed + t + T.po; p.setSelectionRange(T.od + t.length, T.od + t.length); this.dopasuj(); this.o.pisze(this.tajne ? '' : p.value); U.powiedz(t); return; }
      const k = p.selectionStart, u = CT.uzupelnij(this.m, p.value, k); if (!u.lista.length) { this.el.classList.remove('dzwonek'); void this.el.offsetWidth; this.el.classList.add('dzwonek'); U.powiedz(L('Nic nie pasuje.', 'No match.')); return; }
      const przed = p.value.slice(0, u.od), po = p.value.slice(k), wst = t => { p.value = przed + t + po; p.setSelectionRange(u.od + t.length, u.od + t.length); this.dopasuj(); this.o.pisze(this.tajne ? '' : p.value); U.powiedz(t); };
      if (u.w) { wst(u.lista[0].tekst); this.tab = { w: 1, i: 0, lista: u.lista, przed, po, od: u.od }; return; }
      if (u.lista.length === 1) { const x = u.lista[0]; wst(x.tekst + (x.d ? '' : ' ')); this.tab = null; return; }
      let w = u.lista[0].tekst; for (const x of u.lista) while (!x.tekst.startsWith(w)) w = w.slice(0, -1); if (w.length > u.slowo.length) { wst(w); return; }
      if (this.tab && this.tab.raz) { const t = p.value; this.utrwal(t); const S = Math.max(...u.lista.map(x => x.n.length)) + 2, kol = Math.max(1, Math.floor(this.wymiary().cols / S)); u.lista.forEach((x, i) => this.pisz((x.n + (x.d ? '/' : '')).padEnd(S) + ((i + 1) % kol && i < u.lista.length - 1 ? '' : '\n'), x.d ? 'kat' : '')); this.tab = null; this.wDol(); U.powiedz(L('Pasuje: ', 'Matches: ') + u.lista.slice(0, 20).map(x => x.n).join(', ')); } else this.tab = { raz: 1 };
    }
    // ---- less, man i top: tekst na całym ekranie
    pager(y) {
      return new Promise(res => { let zegar = 0; const tr = h('pre', { tabindex: 0, 'data-skup': 1 }, y.t), zam = () => { clearInterval(zegar); n.remove(); this.nakl = null; this.stan = 'bieg'; res(); }, n = h('div.nakladka', { role: 'region', 'aria-label': y.n || 'less' }, tr, h('div.n-dol', {}, h('span', {}, y.n || ''), h('button', { type: 'button', onclick: zam }, L('Zamknij (q)', 'Close (q)'))));
        n.addEventListener('keydown', e => { const W = tr.clientHeight; if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape' || e.ctrlKey && e.key === 'c' && !String(getSelection())) { e.preventDefault(); zam(); } else if (e.key === ' ' && e.target === tr) { e.preventDefault(); tr.scrollBy({ top: W * .9 }); } else if (e.key === 'b') tr.scrollBy({ top: -W * .9 }); else if (e.key === 'g') tr.scrollTop = 0; else if (e.key === 'G') tr.scrollTop = 1e7; else if (e.key === 'j' || e.key === 'Enter' && e.target === tr) tr.scrollBy({ top: 20 }); else if (e.key === 'k') tr.scrollBy({ top: -20 }); });
        this.stan = 'pager'; this.nakl = zam; this.el.append(n); tr.focus(); U.powiedz(y.t.slice(0, 500)); if (y.zywe) { const x0 = this.o.sesja(); zegar = setInterval(() => { if (!n.isConnected || x0 !== this.o.sesja()) return zam(); tr.textContent = y.zywe(); }, 2000); } });
    }
    edytor(y) {
      return new Promise(res => {
        const nano = y.app === 'nano', pole = h('textarea.e-pole', { value: y.t, 'data-skup': 1, 'aria-label': L('Treść pliku ', 'Content of the file ') + (y.n || ''), spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' }), nazwa = h('input', { value: y.n || '', 'aria-label': L('Nazwa pliku', 'File name'), autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' }), stat = h('span.e-stan', { role: 'status' }); let zapisany = y.t;
        const zam = () => { n.remove(); this.nakl = null; this.stan = 'bieg'; res(); }, zapisz = () => { if (!nazwa.value.trim()) { stat.textContent = L('Najpierw podaj nazwę pliku.', 'Give the file a name first.'); nazwa.focus(); return false; } let t = pole.value; if (nano && t && !t.endsWith('\n')) t += '\n'; const b = y.zapisz(nazwa.value.trim(), t); if (b) { stat.textContent = nano ? '[ Error writing ' + nazwa.value + ': ' + b + ' ]' : b; return false; } zapisany = pole.value; const ile = CT.linie(t).length; stat.textContent = nano ? '[ Wrote ' + ile + ' line' + (ile === 1 ? '' : 's') + ' ]' : L('Zapisano.', 'Saved.'); return true; };
        const wyjdz = () => { if (pole.value === zapisany) return zam(); dol.hidden = true; pyt.hidden = false; pyt.querySelector('button').focus(); }, B = (t, f, o) => h('button', { type: 'button', onclick: f, title: o }, t);
        const dol = h('div.n-dol', {}, stat, nano ? [B('^O Write Out', () => { zapisz(); pole.focus(); }, L('Zapisz (Ctrl+O)', 'Save (Ctrl+O)')), B('^X Exit', wyjdz, L('Wyjdź (Ctrl+X)', 'Exit (Ctrl+X)'))] : [B(L('Zapisz (Ctrl+S)', 'Save (Ctrl+S)'), () => { zapisz(); pole.focus(); }), B(L('Zamknij (Esc)', 'Close (Esc)'), wyjdz)]);
        const pyt = h('div.n-dol', { hidden: true }, h('span', {}, nano ? 'Save modified buffer?' : L('Zapisać zmiany?', 'Save the changes?')), B(nano ? 'Y Yes' : L('Zapisz', 'Save'), () => { pyt.hidden = true; dol.hidden = false; if (zapisz()) zam(); }), B(nano ? 'N No' : L('Nie zapisuj', 'Do not save'), zam), B(nano ? '^C Cancel' : L('Wróć', 'Back'), () => { pyt.hidden = true; dol.hidden = false; pole.focus(); }));
        const n = h('div.nakladka.edytor.e-' + y.app, { role: 'region', 'aria-label': y.app }, h('div.e-gora', {}, h('span', {}, nano ? 'GNU nano' : y.app === 'edit' ? 'EDIT' : L('Notatnik', 'Notepad')), nazwa), pole, dol, pyt);
        n.addEventListener('keydown', e => { const c = e.ctrlKey || e.metaKey, z = e.key.toLowerCase(); if (c && (z === 's' || nano && z === 'o')) { e.preventDefault(); zapisz(); } else if (c && z === 'x' && nano && pole.selectionStart === pole.selectionEnd) { e.preventDefault(); wyjdz(); } else if (e.key === 'Escape') { e.preventDefault(); if (pyt.hidden) wyjdz(); else { pyt.hidden = true; dol.hidden = false; pole.focus(); } } else if (nano && !pyt.hidden && (z === 'y' || z === 'n')) { e.preventDefault(); pyt.children[z === 'y' ? 1 : 2].click(); } else if (e.key === 'Enter' && e.target === nazwa) { e.preventDefault(); if (zapisz()) pole.focus(); } });
        this.stan = 'edytor'; this.nakl = zam; this.el.append(n); pole.focus(); pole.setSelectionRange(0, 0); if (!y.n) nazwa.focus();
      });
    }
    // Pasek klawiszy, których brakuje na klawiaturze telefonu
    pasek() {
      const w = this.m.os !== 'linux', K = (t, f, o) => h('button', { type: 'button', 'aria-label': o || t, onpointerdown: e => e.preventDefault(), onclick: () => { if (typeof f === 'string') { if (this.stan === 'key') this.klucz(f); else this.wstaw(f); } else f(); if (document.activeElement !== this.pole && !this.nakl) this.skup(); } }, t), Z = z => K(z, z);
      const A = [K('Tab', () => this.uzupelnij(1), L('Tab: uzupełnij nazwę', 'Tab: complete the name')), K('↑', () => this.historia(-1), L('Poprzednie polecenie', 'Previous command')), Z(w ? '\\' : '/'), Z(w ? '/' : '-'), Z('|'), Z('>'), Z('*')], B = [K('^C', () => this.przerwij(), L('^C, czyli Ctrl+C: przerwij', '^C, that is Ctrl+C: stop')), K('↓', () => this.historia(1), L('Następne polecenie', 'Next command')), Z('"'), Z(w ? '%' : '~'), Z(w ? '&' : '$'), Z('.'), Z(w ? '-' : '&')];
      const p = h('div.klawisze', { role: 'toolbar', 'aria-label': L('Klawisze terminala', 'Terminal keys') }), rysuj = l => p.replaceChildren(...l, K('…', () => rysuj(l === A ? B : A), L('Więcej klawiszy', 'More keys'))); rysuj(A); return p;
    }
  }
  CT.Terminal = Terminal;
})(globalThis.CT);
