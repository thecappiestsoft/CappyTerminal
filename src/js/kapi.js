/* CappyTerminal – Kapi, praktykantka w serwerowni. Własny rysunek wektorowy: profil z długim pyskiem, łapki na blacie.
   Miny: spokoj, mowi, radosc, wow, szok, mysli, mdleje. Ruch opisuje css/kapi.css. */
(function (CT) {
  'use strict';
  const GLOWA = `
    <g class="k-ucho k-ucho2"><path d="M166 44c-3-12 2-21 11-21 9 0 13 9 11 21z" fill="#75492a"/></g>
    <path class="k-czaszka" d="M206 58C196 45 178 40 158 41 130 42 98 49 68 52 48 54 37 63 35 80 33 95 33 109 36 119 40 131 52 135 70 136 98 138 116 142 134 151 158 163 196 164 212 140 222 116 220 78 206 58Z" fill="#a9713f"/>
    <path d="M196 48c-12-6-26-7-40-6-28 1-58 8-88 10-14 2-23 6-28 14 34-3 64-8 94-12 24-3 44-5 62-6Z" fill="#bd8850"/>
    <path d="M36 119c-3-12-3-26-1-39 2-17 13-26 33-28 7 9 9 19 5 30-5 14-17 26-37 37Z" fill="#7b4e2d"/>
    <ellipse cx="47" cy="72" rx="4.4" ry="3.2" transform="rotate(-35 47 72)" fill="#2a1710"/>
    <g fill="#7b4e2d"><circle cx="82" cy="98" r="1.8"/><circle cx="92" cy="92" r="1.8"/><circle cx="93" cy="103" r="1.8"/></g>
    <g class="k-ucho"><path d="M184 50c-5-14 1-27 13-27 11 0 16 12 11 27-4 9-20 10-24 0Z" fill="#8b5932"/><path d="M190 48c-3-9 1-17 7-17 6 0 8 8 5 17-2 5-10 5-12 0Z" fill="#5a3620"/></g>
    <path class="k-usta k-usta-n" d="M37 114c12 5 24 5 35 2 6-2 10-5 13-9" fill="none" stroke="#3b2114" stroke-width="3.6" stroke-linecap="round"/>
    <g class="k-usta k-usta-o"><path d="M36 114c2 24 12 33 30 33 20 0 40-3 62 0l-20-34Z" fill="#a9713f"/><path d="M37 113c15 6 34 5 52-3-1 18-11 28-27 28-15 0-24-10-25-25Z" fill="#4a1c17"/><path d="M48 131c8-6 20-6 28 0-7 8-21 9-28 0Z" fill="#e58a7d"/><path d="M41 115l12 1-1 9h-9Z" fill="#fff6e0"/></g>
    <g class="k-oko k-oko-n"><ellipse cx="139" cy="71" rx="7.2" ry="8.2" fill="#24130c"/><circle cx="136.4" cy="67.8" r="2.6" fill="#fff"/><path class="k-powieka" d="M130 61h18v20h-18z" fill="#b07a44"/></g>
    <g class="k-oko k-oko-w"><circle cx="139" cy="70" r="12.5" fill="#fff"/><circle cx="136" cy="71" r="6" fill="#24130c"/><circle cx="134" cy="68" r="2" fill="#fff"/></g>
    <path class="k-oko k-oko-r" d="M129 74c3-9 17-10 21 0" fill="none" stroke="#24130c" stroke-width="4.6" stroke-linecap="round"/>
    <path class="k-oko k-oko-x" d="M132 64l14 13M146 64l-14 13" fill="none" stroke="#24130c" stroke-width="4.4" stroke-linecap="round"/>
    <path class="k-brew" d="M128 55c6-4 15-5 22-2" fill="none" stroke="#5a3620" stroke-width="4" stroke-linecap="round"/>`;
  const KAPI = `<svg class="kapi" viewBox="0 0 300 210" data-mina="spokoj" role="img">
    <g class="k-calosc">
      <g class="k-tulow"><path class="k-grzbiet-l" d="M158 116C162 86 174 72 192 73 226 75 254 94 271 122 286 147 294 180 294 214L150 214C147 190 150 164 158 116Z" fill="#a0683a"/><path class="k-grzbiet" d="M172 74C178 52 194 44 214 52 242 63 262 86 274 112 288 142 294 178 294 214L150 214C146 186 148 160 160 138Z" fill="#a0683a"/><path d="M294 214c0-22-3-44-9-62-13 14-19 38-19 62Z" fill="#87562f"/>
        <path d="M160 146c16 22 52 26 92-8" fill="none" stroke="#f2b705" stroke-width="8" stroke-linecap="round"/><path d="M190 154l-6 20" stroke="#f2b705" stroke-width="6" stroke-linecap="round"/>
        <g class="k-plakietka"><rect x="164" y="172" width="38" height="27" rx="4" fill="#fff" stroke="#22333d" stroke-width="3"/><path d="M171 181h12M171 189h20" stroke="#22333d" stroke-width="3" stroke-linecap="round"/><circle cx="193" cy="181" r="3.6" fill="#1f8a5b"/></g></g>
      <g class="k-glowa">${GLOWA}</g>
      <g class="k-lapa k-lapa1"><path d="M150 214c-6-14 2-26 18-26h16c10 0 16 8 14 26Z" fill="#54331f"/><path d="M160 203v9M170 201v11M181 203v9" stroke="#2f1b10" stroke-width="3" stroke-linecap="round"/></g>
      <g class="k-lapa k-lapa2"><path d="M212 214c-6-14 2-25 17-25h15c10 0 16 8 14 25Z" fill="#54331f"/><path d="M222 203v9M232 201v11M243 203v9" stroke="#2f1b10" stroke-width="3" stroke-linecap="round"/></g>
    </g>
    <g class="k-znak"><text x="96" y="36" font-size="40" font-weight="700" fill="#22333d" font-family="Roboto,sans-serif">?</text></g>
    <g class="k-gwiazdki"><path d="M108 26l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#f2b705"/><path d="M196 8l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#2f7fd1"/></g>
  </svg>`;
  CT.KAPI_GLOWA = GLOWA; CT.KAPI_SVG = KAPI;
  if (typeof document === 'undefined') return;
  CT.kapi = opis => {
    const d = document.createElement('div'); d.className = 'kapi-ramka'; d.innerHTML = KAPI; const s = d.firstElementChild; s.setAttribute('aria-label', opis || 'Kapi'); let t = 0, tm = 0;
    return { el: d, mina(m, ms) { clearTimeout(t); s.dataset.mina = m; if (ms) t = setTimeout(() => { s.dataset.mina = 'spokoj'; }, ms); }, mow(ms) { clearTimeout(tm); s.classList.add('mowi'); tm = setTimeout(() => s.classList.remove('mowi'), ms); }, get teraz() { return s.dataset.mina; } };
  };
})(globalThis.CT = globalThis.CT || {});
