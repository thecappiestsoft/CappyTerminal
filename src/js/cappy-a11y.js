/* cappy-a11y v1 – fragmenty ze wzorca WCAG dla aplikacji CappySoft (kopia lokalna).
   Tytuł karty z nazwą ekranu, link „Przejdź do treści” i układ, który rośnie, gdy tekst się nie mieści. Ogłaszanie dla czytników: U.powiedz w narzedzia.js. */
(function (CT) {
  'use strict';
  const U = CT.UI, L = U.L, app = document.getElementById('app'), skok = document.querySelector('.skip-link'), tresc = () => app.querySelector('main');
  // href="#main" zmieniłby adres ekranu, więc link sam przenosi fokus
  skok.addEventListener('click', e => { e.preventDefault(); const m = tresc(); if (m) m.focus(); });
  // Zmiana ekranu: #main dla linku i tytuł karty, np. „Piaskownica (Linux) – CappyTerminal”
  const ekran = () => {
    const m = tresc(), t = app.querySelector('.s-tytul h1'), b = app.querySelector('.stanowisko .s-tytul .blacha'); if (m) m.id = 'main'; skok.textContent = L('Przejdź do treści', 'Skip to content');
    if (t) document.title = t.textContent + (b && /^(Linux|Windows)/.test(b.textContent) ? ' (' + b.textContent + ')' : '') + ' – ' + U.nazwa(); ro.disconnect(); ciasno(); app.querySelectorAll('.start, .mapa, .urz > span, .pokoj b, .pokoj .nr').forEach(e => ro.observe(e));
  };
  // Ekran startowy i mapa mieszczą się na telefonie bez przewijania. Gdy ktoś zwiększy tekst albo odstępy (1.4.4, 1.4.12), strona rośnie zamiast ucinać napisy.
  const ciasno = () => {
    const e = app.querySelector('.start, .mapa'); if (!e) return; const byl = e.classList.contains('ciasno'); e.classList.remove('ciasno');
    const zle = (getComputedStyle(e).overflowY !== 'visible' && e.scrollHeight > e.clientHeight + 1) || [...e.querySelectorAll('.urz, .pokoj')].some(x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1 || [...x.querySelectorAll('b, small')].some(y => y.getClientRects().length && y.getBoundingClientRect().bottom > x.getBoundingClientRect().bottom + 1));
    if (zle) e.classList.add('ciasno'); if (zle !== byl) dispatchEvent(new Event('resize'));
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(ciasno));
  new MutationObserver(ekran).observe(app, { childList: true });
})(globalThis.CT);
