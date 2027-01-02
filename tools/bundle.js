'use strict';
// Składa aplikację w jeden plik HTML: node tools/bundle.js → dist/<nazwa>.html
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), cz = f => fs.readFileSync(path.join(R, f), 'utf8'), src = cz('index.html'), N = path.basename(R);
const ikona = 'data:image/svg+xml;base64,' + Buffer.from(cz('icon.svg')).toString('base64');
const h = src.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => `<style>\n${cz(f).replace(/url\(\.\.\/\.\.\/(fonts\/[\w-]+\.woff)\)/g, (_2, p) => `url(data:font/woff;base64,${fs.readFileSync(path.join(R, p)).toString('base64')})`)}</style>`).replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${cz(f).replace(/<\/script/gi, '<\\/script')}</script>`).replace(/href="icon\.svg"/g, () => `href="${ikona}"`);
if (/url\(\.\./.test(h) || /(?:src|href)="(?!data:|#main"|https:\/\/(?:app\.)?cappysoft\.pl[\/"])/.test(h.replace(/<script>[^]*?<\/script>/g, ''))) throw new Error('Został odnośnik do osobnego pliku.');
fs.mkdirSync(path.join(R, 'dist'), { recursive: true }); fs.writeFileSync(path.join(R, `dist/${N}.html`), h); const kb = Math.round(Buffer.byteLength(h) / 1024); console.log(`dist/${N}.html`, kb + ' kB'); if (kb >= 1000) { console.error('Plik ma przekroczony 1 MB'); process.exitCode = 1; }
