/* CappyTerminal – drobne narzędzia strony: elementy, okna dialogowe, zapis w przeglądarce, ustawienia.
   Tekst zawsze trafia do strony jako tekst: h() nie przyjmuje HTML. */
(function (CT) {
  'use strict';
  const U = CT.UI = { klucz: 'cappyterminal' };
  const h = U.h = (tag, a, ...dz) => {
    const [n, ...kl] = tag.split('.'), e = document.createElement(n || 'div'); if (kl.length) e.className = kl.join(' ');
    for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'value' || k === 'checked') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    for (const x of dz.flat(3)) if (x !== null && x !== undefined && x !== false) e.append(x); return e;
  };
  const NS = 'http://www.w3.org/2000/svg'; U.svg = (n, a, ...dz) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); e.append(...dz); return e; };
  // Ikony: cienkie kreski, własne ścieżki
  const IK = { cofnij: 'M4 10h11a5 5 0 0 1 0 10H9M4 10l5-5M4 10l5 5', nowa: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v5h-5', wstecz: 'M15 5l-7 7 7 7', menu: 'M5 7h14M5 12h14M5 17h14', drzewo: 'M5 4v14h5M5 9h5M12 7h7v4h-7zM12 16h7v4h-7z', lupa: 'M10 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12M15 15l5 5', dalej: 'M9 5l7 7-7 7', kopiuj: 'M9 9h10v11H9zM15 9V4H5v11h4', x: 'M6 6l12 12M18 6L6 18', ust: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M10 14v6', druk: 'M7 9V4h10v5M7 18H4V9h16v9h-3M7 14h10v6H7z' };
  U.ikona = n => { const s = U.svg('svg', { viewBox: '0 0 24 24', class: 'ik', 'aria-hidden': 'true' }); s.append(U.svg('path', { d: IK[n] })); return s; };
  let P = null; U.L = (a, b) => P && P.lang === 'en' ? b : a;
  U.wczytaj = () => { let z = null; try { z = JSON.parse(localStorage.getItem(U.klucz + '.postep')); } catch (e) { /* brak zapisu albo zablokowana pamięć */ } P = U.P = { ...CT.nowyPostep(), ...(z && z.wersja === 1 ? z : { lang: /^pl\b/i.test(navigator.language || 'pl') ? 'pl' : 'en' }) }; const q = new URLSearchParams(location.search).get('lang'); if (q === 'pl' || q === 'en') P.lang = q; U.zastosuj(); return P; };
  U.zapisz = () => { try { localStorage.setItem(U.klucz + '.postep', JSON.stringify(P)); return true; } catch (e) { return false; } };
  U.dane = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(U.klucz + '.' + k)); if (v === null) localStorage.removeItem(U.klucz + '.' + k); else localStorage.setItem(U.klucz + '.' + k, JSON.stringify(v)); } catch (e) { return null; } };
  U.ruch = () => P.ruch && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  U.zastosuj = () => { const d = document.documentElement; d.lang = P.lang; d.classList.toggle('ruch', U.ruch()); d.dataset.swiatlo = P.ciemno ? 'zgaszone' : 'zapalone'; d.style.setProperty('--skala', P.skala || 1); };
  U.czekaj = ms => new Promise(r => setTimeout(r, ms));
  U.telefon = () => matchMedia('(max-width: 760px), (max-height: 480px)').matches;
  // Klawiatura ekranowa zmniejsza widoczny obszar, a nie stronę
  U.wysokosc = () => { const v = window.visualViewport, f = () => { document.documentElement.style.setProperty('--h', Math.round(v ? v.height : innerHeight) + 'px'); if (v && v.offsetTop) scrollTo(0, 0); }; if (v) { v.addEventListener('resize', f); v.addEventListener('scroll', f); } addEventListener('resize', f); f(); };
  // cappy-a11y v1 – announce. Komunikaty z tej samej chwili (wynik polecenia, cel, Kapi) idą jednym tekstem, żeby jeden nie zagłuszył drugiego; przy otwartym oknie trafiają do jego środka, bo reszta strony jest wtedy wyłączona.
  const czeka = { 'a11y-polite': [], 'a11y-alert': [] }, kiedy = {};
  U.powiedz = (t, pilne) => { const id = pilne ? 'a11y-alert' : 'a11y-polite', q = czeka[id]; if (!t) return; if (!q.includes(t)) q.push(t); clearTimeout(kiedy[id]); kiedy[id] = setTimeout(() => { const e = document.getElementById(id), x = q.join(' \n'); q.length = 0; if (!e) return; const g = [...document.querySelectorAll('dialog[open]')].pop() || document.body; if (e.parentNode !== g) g.append(e); e.textContent = ''; kiedy[id] = setTimeout(() => { e.textContent = x; }, 60); }, 80); };
  // cappy-a11y v1 – przewijany fragment bez przycisków w środku da się przewinąć z klawiatury
  U.przewijane = (...l) => requestAnimationFrame(() => l.forEach(e => { if (!e || !e.isConnected) return; const s = getComputedStyle(e), d = (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(s.overflowY)) || (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(s.overflowX)); if (d && !e.querySelector('button:not(:disabled), a[href], input, select, textarea, summary, [tabindex="0"]')) e.tabIndex = 0; else e.removeAttribute('tabindex'); }));
  // Okno dialogowe: {tytul, tresc: [węzły], przyciski: [[napis, fn|wartość, klasa]], klasa} → Promise z wartością przycisku (null po Esc)
  U.okno = o => new Promise(res => {
    const wroc = document.activeElement, d = h('dialog', { class: 'okno ' + (o.klasa || ''), 'aria-labelledby': 'okno-t' }), zam = v => { d.close(); document.body.append(...d.querySelectorAll('#a11y-polite, #a11y-alert')); d.remove(); if (wroc && wroc.isConnected) wroc.focus(); res(v); };
    d.append(h('div.okno-g', {}, h('h2', { id: 'okno-t', tabindex: -1 }, o.tytul), o.bezX ? null : h('button.ikona', { type: 'button', 'aria-label': U.L('Zamknij', 'Close'), onclick: () => zam(null) }, U.ikona('x'))), h('div.okno-t', {}, typeof o.tresc === 'function' ? o.tresc(zam) : o.tresc), o.przyciski && o.przyciski.length ? h('div.okno-p', {}, o.przyciski.map(([t, v, k]) => h('button.' + (k || 'zwykly'), { type: 'button', onclick: () => zam(typeof v === 'function' ? v() : v) }, t))) : '');
    d.addEventListener('cancel', e => { e.preventDefault(); if (!o.bezX) zam(null); }); d.addEventListener('click', e => { if (e.target === d && !o.bezX) zam(null); }); document.body.append(d); d.showModal(); const g = d.querySelector('.okno-p .glowny') || d.querySelector('h2'); g.focus(); U.przewijane(d.querySelector('.okno-t'));
  });
  U.kopiuj = async (t, b) => { let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { const a = h('textarea', { value: t, class: 'ukryte' }); (b && b.closest('dialog') || document.body).append(a); a.select(); try { ok = document.execCommand('copy'); } catch (f) { ok = false; } a.remove(); } U.powiedz(ok ? U.L('Skopiowano', 'Copied') : U.L('Nie udało się skopiować', 'Copying did not work')); if (b) { const s = b.lastChild.textContent; b.lastChild.textContent = ok ? U.L('Skopiowano', 'Copied') : U.L('Nie udało się', 'Did not work'); setTimeout(() => { b.lastChild.textContent = s; }, 1600); } return ok; };
  U.przelacznik = (t, w, f, opis) => { const b = h('button.przelacznik', { type: 'button', role: 'switch', 'aria-checked': String(!!w), onclick: () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); f(v); } }, h('span', {}, t, opis ? h('small', {}, opis) : ''), h('i')); return b; };
  U.wybor = (nazwa, opcje, w, f) => h('div.wybor', { role: 'group', 'aria-label': nazwa }, opcje.map(([v, t]) => { const b = h('button', { type: 'button', 'aria-pressed': String(v === w), onclick: () => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', String(x === b)); f(v); } }, t); return b; }));
  U.ustawienia = (odswiez, wiecej) => { const L = U.L; let jez = P.lang; return U.okno({ tytul: L('Ustawienia', 'Settings'), klasa: 'ustawienia', tresc: zam => [
    h('div.pole', {}, h('span', {}, L('Język', 'Language')), U.wybor(L('Język', 'Language'), [['pl', 'Polski'], ['en', 'English']], P.lang, v => { if (v === jez) return; P.lang = v; U.zapisz(); U.zastosuj(); zam('jezyk'); })),
    h('div.pole', {}, h('span', {}, L('Wielkość tekstu', 'Text size')), U.wybor(L('Wielkość tekstu', 'Text size'), [[.85, L('mała', 'small')], [1, L('zwykła', 'normal')], [1.25, L('duża', 'large')], [1.6, L('rzutnik', 'projector')]], P.skala, v => { P.skala = v; U.zastosuj(); U.zapisz(); dispatchEvent(new Event('resize')); })),
    U.przelacznik(L('Zgaszone światło w serwerowni', 'Lights off in the server room'), P.ciemno, v => { P.ciemno = v; U.zastosuj(); U.zapisz(); }), U.przelacznik(L('Animacje', 'Animations'), P.ruch, v => { P.ruch = v; U.zastosuj(); U.zapisz(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? L('system prosi o mniej ruchu, więc są wyłączone', 'your system asks for less motion, so they are off') : ''), ...(wiecej ? wiecej(zam) : [])] }).then(v => { if (odswiez) odswiez(v); return v; }); };
  U.stopka = () => h('footer.stopka', {}, h('a', { href: 'https://cappysoft.pl', target: '_blank', rel: 'noopener' }, '© 2026 CappySoft.pl'));
})(globalThis.CT);
