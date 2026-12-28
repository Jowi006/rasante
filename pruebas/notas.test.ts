import test from 'node:test';
import assert from 'node:assert/strict';
import { RUTAS, lee, viaje } from './util.ts';
import { curvasDe } from '../app/src/nucleo/curvas.ts';
import { CATALOGO, textoDe, piezasDeCurva } from '../app/src/nucleo/frases.ts';
import { destino, giro, metros, puntoEn, rumbo } from '../app/src/nucleo/geo.ts';
import type { LatLon } from '../app/src/nucleo/tipos.ts';

/** Una carretera inventada: recta, arco de radio r y angulo g (+ derecha), recta. */
function carretera(r: number, g: number, recta = 200): LatLon[] {
  const p: LatLon[] = [[42.8, -2.6]]; let h = 10; const da = (m: number) => p.push(destino(p[p.length - 1]!, h, m));
  for (let i = 0; i < recta / 10; i++) da(10); const largo = (Math.abs(g) * Math.PI * r) / 180, n = Math.max(3, Math.round(largo / 4)); for (let i = 0; i < n; i++) { h += g / n / 2; da(largo / n); h += g / n / 2; } for (let i = 0; i < recta / 10; i++) da(10); return p;
}
test('cada radio da su numero y su lado', () => {
  for (const [r, n] of [[15, 1], [30, 2], [50, 3], [85, 4], [150, 5], [260, 6]] as const) for (const s of [1, -1]) {
    const g = r < 20 ? 115 : 80, c = curvasDe(carretera(r, g * s)); assert.equal(c.length, 1, `radio ${r}`); assert.equal(c[0]!.n, n, `radio ${r}`); assert.equal(c[0]!.lado, s > 0 ? 'derecha' : 'izquierda'); assert.ok(Math.abs(c[0]!.angulo - g) < 14, `angulo ${c[0]!.angulo}`);
  }
});
test('una recta no tiene curvas, y una horquilla se llama horquilla', () => {
  assert.equal(curvasDe(carretera(500, 6)).length, 0); const h = curvasDe(carretera(14, 175)); assert.equal(h.length, 1); assert.ok(h[0]!.horquilla); assert.equal(h[0]!.n, 1);
});
test('abre y cierra', () => {
  const p = carretera(140, 45, 150), q = carretera(35, 60, 150); let h = 10 + 45; const u = p.slice(0, -15); for (let i = 0; i < 15; i++) { h += 4; u.push(destino(u[u.length - 1]!, h, 3)); } for (let i = 0; i < 15; i++) u.push(destino(u[u.length - 1]!, h, 10));
  assert.equal(curvasDe(u)[0]!.forma, 'cierra'); assert.equal(curvasDe([...u].reverse())[0]!.forma, 'abre'); assert.equal(curvasDe(q)[0]!.forma, '');
});
test('las frases salen como en la guia', () => {
  const c = { lado: 'derecha', n: 4, ini: 0, fin: 150, angulo: 60, radio: 90, larga: true, corta: false, forma: '', horquilla: false } as const;
  assert.equal(textoDe(piezasDeCurva(c, 104)), 'Cien. Derecha cuatro, larga.');
  assert.equal(textoDe([...piezasDeCurva({ ...c, larga: false }, 0), ...piezasDeCurva({ ...c, lado: 'izquierda', n: 2, larga: false, forma: 'cierra' }, 5, true)]), 'Derecha cuatro e izquierda dos, cierra.');
  for (const [k, v] of Object.entries(CATALOGO)) assert.ok(v && v.length < 70, k);
});
for (const id of RUTAS) test(`ruta real: ${lee(id).nombre}`, () => {
  const { ruta } = lee(id);
  // 1. cada curva gira de verdad hacia el lado que se dice, mirando el dibujo original de la carretera
  const lados: number[] = [], angulos: string[] = []; let total = 0;
  for (const [k, c] of ruta.curvas.entries()) {
    const A = c.ini - Math.min(12, Math.max(0, (c.ini - (ruta.curvas[k - 1]?.fin ?? 0)) / 2)), B = c.fin + Math.min(12, Math.max(0, ((ruta.curvas[k + 1]?.ini ?? ruta.total) - c.fin) / 2));
    if (ruta.maniobras.some((m) => m.clase !== 'recto' && m.d > A - 25 && m.d < B + 25)) continue;   // junto a un cruce el dibujo lleva el giro del cruce
    let g = 0; const dentro = ruta.puntos.map((p, i) => [p, ruta.acum[i]!] as const).filter(([, d]) => d > A && d < B);
    const antes = puntoEn(ruta.puntos, ruta.acum, A), linea = [antes, ...dentro.map(([p]) => p), puntoEn(ruta.puntos, ruta.acum, B)].filter((p, i, a) => !i || metros(p, a[i - 1]!) > 1);
    for (let i = 2; i < linea.length; i++) g += giro(rumbo(linea[i - 2]!, linea[i - 1]!), rumbo(linea[i - 1]!, linea[i]!));
    total++; if ((g > 0 ? 'derecha' : 'izquierda') !== c.lado) lados.push(c.ini); if (Math.abs(Math.abs(g) - c.angulo) > 18 + c.angulo * 0.25) angulos.push(`${c.ini} m: ${c.angulo} y son ${Math.round(Math.abs(g))}`);
  }
  assert.deepEqual(lados, [], 'curvas con el lado cambiado'); assert.ok(angulos.length <= Math.max(1, total * 0.06), `${angulos.length} de ${total} con el giro mal: ${angulos.join('; ')}`);
  // 2. nada se pisa y todo llega a tiempo
  const v = viaje(ruta); let cantadas = 0;
  v.dichos.forEach((x, i) => { if (i) assert.ok(x.t >= v.dichos[i - 1]!.fin - 0.01, `se pisa: ${x.texto}`); });
  for (const n of v.g.notas) {
    const t = v.cuando(n.d);
    if (n.clase === 'maniobra') {
      if (n.m.clase === 'incorporacion' || n.d < 80 || n.d - (v.g.notas.filter((q) => q.clase === 'maniobra' && q.d < n.d).at(-1)?.d ?? -999) < 90) continue;
      const x = v.dichos.filter((q) => q.clave.endsWith(`-${Math.round(n.d)}`) || (/enseguida/.test(q.texto) && q.t < t && t - q.fin < 25)); if (n.m.clase === 'meta' && !n.m.lado) { assert.ok(v.dichos.some((q) => q.clave === 'meta')); continue; }
      assert.ok(x.some((q) => t - q.fin >= 2.3), `${n.m.clase} en ${Math.round(n.d)} m sin avisar a tiempo`);
    } else cantadas++;
  }
  for (const q of v.dichos.filter((q) => q.clave.startsWith('curva'))) { const n = v.g.notas.find((n) => `curva-${Math.round(n.d)}` === q.clave)!; assert.ok(v.cuando(n.d) - q.t > 1.4, `tarde: ${q.texto}`); }
  const dichas = v.dichos.filter((q) => q.clave.startsWith('curva')).reduce((s, q) => s + (q.texto.match(/derecha|izquierda/gi)?.length ?? 0), 0);
  if (cantadas > 5) assert.ok(dichas / cantadas > 0.9, `solo ${dichas} de ${cantadas} curvas`);
  assert.equal(v.ultimo.situacion, 'llegada');
  // 3. en autopista no se cantan curvas; en modo normal, en ningun sitio
  for (const n of v.g.notas) if (n.clase === 'curva') assert.notEqual(ruta.tramos.find((t) => t.ini <= (n.d + n.fin) / 2 && t.fin >= (n.d + n.fin) / 2)?.via, 'autopista');
  assert.equal(viaje(ruta, { rally: false }).g.notas.filter((n) => n.clase === 'curva').length, 0);
  assert.ok(viaje(ruta, { nivel: 'pocas' }).dichos.length <= v.dichos.length && v.dichos.length <= viaje(ruta, { nivel: 'todas' }).dichos.length + 2);
});
test('cada voz grabada tiene todas las frases y la aplicacion las conoce', async () => { const { readFileSync, readdirSync, existsSync } = await import('node:fs'), D = new URL('../app/assets/voces/', import.meta.url), I = readFileSync(new URL('../app/src/voces/indice.ts', import.meta.url), 'utf8'); for (const v of readdirSync(D)) if (existsSync(new URL(`${v}/voz.json`, D))) for (const id of Object.keys(CATALOGO)) assert.ok(I.includes(`/voces/${v}/${id}.`), `falta ${v}/${id}: node voces/generar_voces.mjs --indice`); });
