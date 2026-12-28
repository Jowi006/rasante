// La version de ordenador necesita el motor del mapa suelto en public/. Se copia solo despues de npm install.
import fs from 'node:fs'; import path from 'node:path';
const A = path.join(import.meta.dirname, '..'), D = path.join(A, 'node_modules/maplibre-gl/dist'), P = path.join(A, 'public'); fs.mkdirSync(P, { recursive: true });
if (fs.existsSync(D)) for (const f of ['maplibre-gl-worker.mjs', 'maplibre-gl-shared.mjs']) fs.copyFileSync(path.join(D, f), path.join(P, f));
