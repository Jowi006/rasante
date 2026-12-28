// Necesita el servidor de pruebas en marcha (python servidor.py --paquetes ../paquetes). Si no esta, se salta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcula, planifica, type Motor } from '../app/src/nucleo/planifica.ts';
import { gusto } from '../app/src/nucleo/curvas.ts';
import { EVITAR, type Bonita } from '../app/src/nucleo/peticion.ts';
import type { LatLon } from '../app/src/nucleo/tipos.ts';
const U = process.env.RASANTE_SERVIDOR ?? 'http://127.0.0.1:8765', hay = await fetch(U + '/zonas').then((r) => r.ok).catch(() => false), op = { skip: hay ? false : 'servidor apagado' };
const pide = async (q: string, b: string) => { const r = await fetch(U + q, { method: 'POST', body: b }), t = await r.text(); if (!r.ok) throw new Error(t); return t; };
const motor: Motor = { ruta: (j) => pide('/route', j), atributos: (j) => pide('/trace_attributes', j) }, V: LatLon = [42.8467, -2.6716], L: LatLon = [42.5553, -2.585];
const bonitas: Bonita[] = hay ? JSON.parse(await pide('/sql/alava', JSON.stringify({ sql: 'SELECT * FROM bonitas' }))) : [];
const VIAJES: [string, LatLon, LatLon][] = [['Vitoria-Laguardia', V, L], ['Vitoria-Salinas de Añana', V, [42.8015, -2.9856]], ['Laguardia-Salvatierra', L, [42.8520, -2.3890]], ['Vitoria-Amurrio', V, [43.0530, -3.0010]], ['Vitoria-Aramaio', V, [43.0530, -2.5650]], ['Vitoria-Santa Cruz de Campezo', V, [42.6700, -2.3480]]];
for (const [n, a, b] of VIAJES) test(`tres opciones: ${n}`, op, async (t) => {
  const o = await planifica(motor, [a, b], EVITAR, bonitas), r = o.find((x) => x.estilo === 'rapida')!.ruta, c = o.find((x) => x.estilo === 'curvas')?.ruta, k = o.find((x) => x.estilo === 'corta')?.ruta;
  if (k) assert.ok(k.total < r.total); if (c) { assert.ok(gusto(c.curvas) > gusto(r.curvas)); assert.ok(c.segundos <= Math.max(r.segundos * 1.4, r.segundos + 360) + 1); assert.ok(c.total <= r.total * 1.45 + 1500); }
  t.diagnostic(o.map((x) => `${x.estilo} ${(x.ruta.total / 1000).toFixed(1)} km ${Math.round(x.ruta.segundos / 60)} min ${x.curvas} curvas gusto ${gusto(x.ruta.curvas).toFixed(0)}`).join(' | '));
});
test('evitar autopistas y peajes de verdad', op, async () => { const D: LatLon = [43.1432, -2.962]; const r = (await calcula(motor, [[42.7123, -2.9153], D], 'rapida', { ...EVITAR, autopistas: true, peajes: true }))[0]!; assert.ok(!r.peaje); assert.ok(r.tramos.filter((t) => t.via === 'autopista').reduce((s, t) => s + t.fin - t.ini, 0) < r.total * 0.2); });
test('una parada en medio', op, async () => { const r = (await calcula(motor, [V, [42.6419, -2.7109], L], 'rapida', EVITAR))[0]!; assert.equal(r.maniobras.filter((m) => m.clase === 'parada').length, 1); assert.equal(r.maniobras.filter((m) => m.clase === 'meta').length, 1); });
