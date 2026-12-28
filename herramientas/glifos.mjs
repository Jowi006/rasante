import fs from 'node:fs'; import path from 'node:path'; import { abre } from './navegador.mjs';
const { p, fin } = await abre('/herramientas/glifos.html', 400, 300); const s = await p.evaluate(() => window.salida), D = path.join(import.meta.dirname, '../app/assets/mapa/letras');
for (const [k, v] of Object.entries(s)) { const f = path.join(D, `${k}.pbf`); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(v, 'base64')); console.log(k, fs.statSync(f).size); } await fin();
