// Fabrica los iconos a partir del logo. node icono.mjs
import path from 'node:path'; import { abre } from './navegador.mjs';
const D = path.join(import.meta.dirname, '../app/assets/icono'), { p, fin } = await abre('/herramientas/icono.html', 1024, 1024);
const L = (k, c) => `<g transform="translate(512 512) scale(${k}) translate(-30 -29.500)"><path d="M10 42c9 0 11-15 20-15s11 15 20 15" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="30" cy="16.500" r="4" fill="${c}"/></g>`;
const V = { icono: `<rect width="1024" height="1024" fill="#a9c7e4"/>${L(15.5, '#26323d')}`, frente: L(10.6, '#26323d'), mono: L(10.6, '#ffffff'), portada: `<rect x="62" y="62" width="900" height="900" rx="210" fill="#a9c7e4"/>${L(15, '#26323d')}` };
for (const [n, s] of Object.entries(V)) { await p.evaluate((h) => { document.body.innerHTML = h; document.body.style.background = 'transparent'; }, `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${s}</svg>`); await p.screenshot({ path: path.join(D, `${n}.png`), omitBackground: true }); } await fin();
