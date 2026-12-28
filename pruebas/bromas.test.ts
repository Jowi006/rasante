import test from 'node:test';
import assert from 'node:assert/strict';
import { RUTAS, lee, viaje } from './util.ts';
import { GUIA } from '../app/src/nucleo/guia.ts';
import { broma, CATALOGO, textoDe } from '../app/src/nucleo/frases.ts';
const todas = RUTAS.map((id) => { const { ruta } = lee(id); return { id, ruta, con: viaje(ruta, { bromas: true }).dichos, sin: viaje(ruta).dichos }; });
test('las bromas no quitan, retrasan ni cambian ninguna curva ni desvio', () => { for (const { id, con, sin } of todas) assert.deepEqual(con.filter((q) => q.clave !== 'broma').map((q) => [q.t, q.clave, q.texto]), sin.map((q) => [q.t, q.clave, q.texto]), id); });
test('salen, pero pocas, solo en rectas fuera de la ciudad y sin pisar nada', (t) => {
  let n = 0; for (const { id, ruta, con } of todas) { let ult = -1e9; con.forEach((q, i) => { if (q.clave !== 'broma') return; n++;
    assert.ok(q.t - ult > GUIA.entreBromas, `${id}: seguidas`); ult = q.t; assert.ok(!con[i + 1] || con[i + 1]!.t >= q.fin, `${id}: pisa`);
    assert.ok(!ruta.curvas.some((c) => c.n < 6 && c.fin > q.d + 30 && c.ini < q.d + q.v * (q.fin - q.t)), `${id}: con curva`); assert.ok(ruta.tramos.find((x) => x.fin > q.d)!.via !== 'ciudad', `${id}: ciudad`); }); }
  t.diagnostic(`${n} bromas en ${todas.length} rutas`); assert.ok(n > 0); });
test('se dicen todas antes de repetir y sin el boton no sale ninguna', () => { for (const [q, n] of [['recta', 5], ['limite', 3]] as const) assert.equal(new Set(Array.from({ length: n }, (_, k) => textoDe(broma(q, 7 + k).piezas))).size, n); assert.ok(todas.every((x) => x.sin.every((q) => q.clave !== 'broma'))); });
test('pasarse del limite: avisa las mismas veces que sin bromas, y alguna es broma', () => { const { ruta } = lee('herrera-sur'), v = (bromas: boolean) => viaje(ruta, { avisoLimite: true, bromas }, { prisa: 1.35 }).dichos, L = (bromas: boolean) => v(bromas).filter((q) => q.clave === 'limite'), B = Object.keys(CATALOGO).filter((k) => k.startsWith('broma_limite')).map((k) => CATALOGO[k]); assert.equal(L(true).length, L(false).length); assert.ok(L(true).some((q) => B.includes(q.texto)), L(true).map((q) => q.texto).join('|')); });
