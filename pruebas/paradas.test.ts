// Viajes enteros con parada, de principio a fin. Necesita el servidor de pruebas; si no esta, se salta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcula, type Motor } from '../app/src/nucleo/planifica.ts';
import { EVITAR } from '../app/src/nucleo/peticion.ts';
import { Guia } from '../app/src/nucleo/guia.ts';
import { recorre, type OpcionesSim } from '../app/src/nucleo/simulador.ts';
import { textoDe } from '../app/src/nucleo/frases.ts';
import { AJUSTES_COPILOTO, type LatLon, type Ruta } from '../app/src/nucleo/tipos.ts';
const U = process.env.RASANTE_SERVIDOR ?? 'http://127.0.0.1:8765', hay = await fetch(U + '/zonas').then((r) => r.ok).catch(() => false), op = { skip: hay ? false : 'servidor apagado' };
const pide = async (q: string, b: string) => { const r = await fetch(U + q, { method: 'POST', body: b }), t = await r.text(); if (!r.ok) throw new Error(t); return t; }, motor: Motor = { ruta: (j) => pide('/route', j), atributos: (j) => pide('/trace_attributes', j) };
const V: LatLon = [42.8467, -2.6716], MURGIA: LatLon = [42.9563, -2.8197], SITIOS: Record<string, LatLon> = { hospital: [42.8545, -2.6886], jundiz: [42.8472, -2.7389], armentia: [42.8347, -2.7012], boulevard: [42.8609, -2.6535], gamarra: [42.8790, -2.6480], mendizorroza: [42.8372, -2.6880], altube: [42.9720, -2.8560], salburua: [42.8570, -2.6400] };
const ruta = async (l: LatLon[]) => (await calcula(motor, l, 'rapida', EVITAR))[0]!, parada = (r: Ruta) => r.maniobras.find((m) => m.clase === 'parada')!.d;
function viaje(r: Ruta, o: OpcionesSim) { const g = new Guia(r, AJUSTES_COPILOTO, { t: 0 }), dicho: string[] = [], pide: { t: number; hechas: number }[] = []; let ult = g.reloj(0), hechaEn = -1; for (const s of recorre(r, o)) { ult = s.lectura ? g.gps(s.lectura) : g.reloj(s.t); if (ult.hablar) dicho.push(textoDe(ult.hablar.piezas)); if (ult.recalcular) pide.push({ t: s.t, hechas: g.paradasHechas }); if (g.paradasHechas && hechaEn < 0) hechaEn = s.d; } return { g, dicho, pide, ult, hechaEn }; }
for (const [n, p] of Object.entries(SITIOS)) {
  test(`parada en ${n}: la hace, lo dice y llega al final`, op, async () => { const r = await ruta([V, p, MURGIA]); for (const semilla of [1, 2, 3]) { const v = viaje(r, { semilla }); assert.equal(v.g.paradasHechas, 1); assert.ok(Math.abs(v.hechaEn - parada(r)) < 45, `la da por hecha a ${Math.round(parada(r) - v.hechaEn)} m`); assert.equal(v.dicho.filter((x) => /Parada hecha/.test(x)).length, 1); assert.deepEqual(v.pide, []); assert.equal(v.ult.situacion, 'llegada'); } });
  test(`parada en ${n}: entra a repostar, espera y no le manda volver`, op, async () => { const r = await ruta([V, p, MURGIA]); for (const antes of [10, 30]) { const v = viaje(r, { entraEn: { d: parada(r) - antes, lejos: 45, segundos: 90 } }); assert.equal(v.g.paradasHechas, 1); assert.equal(v.pide.filter((x) => !x.hechas).length, 0, 'recalcula sin haber hecho la parada'); assert.equal(v.ult.situacion, 'llegada'); } });
}
test('dos paradas seguidas, en su orden', op, async () => { const r = await ruta([V, SITIOS.hospital!, SITIOS.jundiz!, MURGIA]), v = viaje(r, {}); assert.equal(v.g.paradasHechas, 2); assert.deepEqual(v.pide, []); assert.equal(v.ult.situacion, 'llegada'); });
test('aparcar junto al destino es llegar', op, async () => { const r = await ruta([V, MURGIA]), v = viaje(r, { entraEn: { d: r.total - 45, lejos: 30, segundos: 20 } }); assert.equal(v.pide.length, 0); assert.equal(v.ult.situacion, 'llegada'); });
