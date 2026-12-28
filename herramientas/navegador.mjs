// Abre una pagina de esta carpeta en un navegador sin ventana. Usa el Chrome o el Edge del ordenador.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(path.join(import.meta.dirname, '../app/package.json'))('playwright-core'), BASE = path.join(import.meta.dirname, '..');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.ttf': 'font/ttf', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.glb': 'model/gltf-binary' };
export const NAVEGADOR = [process.env.RASANTE_NAVEGADOR, '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((x) => x && fs.existsSync(x));
export const lanza = () => chromium.launch({ executablePath: NAVEGADOR, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
export async function abre(pagina, w, h, dpr = 1) {
  const s = http.createServer((q, r) => { const f = path.join(BASE, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(BASE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': T[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((k) => s.listen(0, '127.0.0.1', k)); const b = await lanza(), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && console.log(m.text()));
  await p.goto(`http://127.0.0.1:${s.address().port}${pagina}`); await p.waitForFunction(() => document.title === 'listo', null, { timeout: 120000 }); return { p, fin: async () => { await b.close(); s.close(); } };
}
