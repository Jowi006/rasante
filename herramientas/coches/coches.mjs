// Fabrica las fotos de los coches de serie y el estudio que va dentro de la aplicacion.
//   node coches/coches.mjs                      todo
//   node coches/coches.mjs mio.glb nombre [giro] anade un .glb como modelo de serie (giro: 0 a 3 cuartos de vuelta)
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { abre } from '../navegador.mjs';
const A = path.join(import.meta.dirname, '../../app'), D = path.join(A, 'assets/coches'), req = createRequire(path.join(A, 'package.json')), COLORES = { rojo: '#e2001f', azul: '#0a4fe0', naranja: '#ff6b00', amarillo: '#ffc800', blanco: '#f4f6f8', grafito: '#2b313b' };
const r = await req('esbuild').build({ entryPoints: [path.join(import.meta.dirname, 'estudio.js')], bundle: true, minify: true, format: 'iife', write: false, nodePaths: [path.join(A, 'node_modules')], legalComments: 'none' });
fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, 'estudio.html'), `<!doctype html><meta charset="utf-8"><title>…</title><body><script>${r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')}</script>`);
const { p, fin } = await abre('/app/assets/coches/estudio.html', 300, 300), png = (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
const mete = (n, x) => { const d = path.join(D, n); fs.mkdirSync(d, { recursive: true }); x.giros.forEach((u, i) => png(path.join(d, `${i}.png`), u)); png(path.join(d, 'muestra.png'), x.muestra); };
const [, , glb, nombre, giro] = process.argv; if (glb) mete(nombre, await p.evaluate(([b, g]) => window.estudio.deArchivo(b, g), [fs.readFileSync(glb).toString('base64'), +(giro ?? 0)]));
else for (const m of ['compacto', 'berlina', 'suv']) for (const [c, h] of Object.entries(COLORES)) mete(`${m}-${c}`, await p.evaluate(([m, h]) => window.estudio.deSerie(m, h), [m, h]));
await fin(); const J = fs.readdirSync(D).filter((x) => fs.statSync(path.join(D, x)).isDirectory()).sort();
fs.writeFileSync(path.join(A, 'src/coches/indice.ts'), `// Lo escribe herramientas/coches/coches.mjs. No tocar a mano.\nexport const JUEGOS: Record<string, { giros: number[]; muestra: number }> = {\n${J.map((j) => `  '${j}': { giros: [${Array.from({ length: 16 }, (_, i) => `require('../../assets/coches/${j}/${i}.png')`).join(', ')}], muestra: require('../../assets/coches/${j}/muestra.png') },`).join('\n')}\n};\n`);
console.log(J.length, 'juegos');
