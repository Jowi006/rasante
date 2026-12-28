import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DATOS, RUTAS, lee, viaje } from './util.ts';
import { Guia } from '../app/src/nucleo/guia.ts';
import { recorre } from '../app/src/nucleo/simulador.ts';
import { FIN_SALIDA, PASOS, hayQueEnsenarlo, sePuedeSalir } from '../app/src/nucleo/semaforo.ts';
import { esDeNoche } from '../app/src/nucleo/sol.ts';
import { fonetica, normaliza } from '../app/src/nucleo/texto.ts';
import { adelanta, ritmoDe, vientoDe, FLUIDO, type Meta } from '../app/src/nucleo/fluido.ts';
import { metros } from '../app/src/nucleo/geo.ts';
import { GUIA } from '../app/src/nucleo/guia.ts';
import { AJUSTES_COPILOTO } from '../app/src/nucleo/tipos.ts';
import { textoDe } from '../app/src/nucleo/frases.ts';
import { eligeCurvas, peticion, EVITAR } from '../app/src/nucleo/peticion.ts';

test('la posicion no se va nunca mas de lo que baila el GPS', () => { for (const id of ['herrera-sur', 'sa-calobra', 'palma-centro', 'ap68']) { const { ruta } = lee(id); viaje(ruta, {}, { ruido: 9 }, (e, s) => { if (s.lectura && e.situacion !== 'llegada') assert.ok(Math.abs(e.d - s.d) < 35, `${id}: ${e.d | 0} en vez de ${s.d | 0}`); }); } });
test('tuneles: sigue contando sin senal y no dice que se ha perdido', () => {
  const { ruta } = lee('ap1-tuneles'), largos = ruta.tramos.filter((t) => t.tunel && t.fin - t.ini > 400); assert.ok(largos.length > 0); let peor = 0;
  const v = viaje(ruta, {}, {}, (e, s) => { if (!s.lectura) { peor = Math.max(peor, Math.abs(e.d - s.d)); assert.equal(e.recalcular, null); } }); assert.ok(peor < 220, `se desvia ${peor | 0} m`); assert.ok(!v.dichos.some((q) => /Sin señal|salido|Recalculo/.test(q.texto)));
});
test('sin senal fuera de un tunel: avisa una vez y se recupera', () => { const { ruta } = lee('anana'), v = viaje(ruta, {}, { sinSenal: [[6000, 7200]] }); assert.equal(v.dichos.filter((q) => /Sin señal/.test(q.texto)).length, 1); assert.equal(v.dichos.filter((q) => /Vuelve la señal/.test(q.texto)).length, 1); assert.equal(v.ultimo.situacion, 'llegada'); });
test('desvio equivocado: pide otra ruta enseguida, sin agobiar', () => {
  for (const id of RUTAS) {
    const { ruta } = lee(id), corte = ruta.total * 0.4, g = new Guia(ruta, AJUSTES_COPILOTO), pide: number[] = [], dice: string[] = []; let salio = -1;
    for (const s of recorre(ruta, { seSaleEn: corte, perderEnTuneles: false })) { if (s.d >= corte && salio < 0) salio = s.t; if (salio > 0 && s.t > salio + 60) break; const e = g.gps(s.lectura!); if (e.recalcular) pide.push(s.t); if (e.hablar && /salido|Cambio de ruta/.test(textoDe(e.hablar.piezas))) dice.push(textoDe(e.hablar.piezas)); if (salio < 0) assert.equal(e.recalcular, null, `${id}: recalcula sin motivo en ${s.d | 0}`); }
    assert.ok(pide.length && pide[0]! - salio <= 6, `${id}: tarda ${(pide[0] ?? 999) - salio} s`); assert.ok(pide.every((t, i) => !i || t - pide[i - 1]! >= 5)); assert.ok(dice.length <= 2, `${id}: lo dice ${dice.length} veces`);
  }
});
test('el aviso del limite es suave y no se repite', () => { const { ruta } = lee('herrera-sur'), v = viaje(ruta, { avisoLimite: true }, { prisa: 1.35 }), n = v.dichos.filter((q) => q.clave === 'limite'); assert.ok(n.length >= 1); n.forEach((q, i) => i && assert.ok(q.t - n[i - 1]!.t >= 90)); assert.equal(viaje(ruta, { avisoLimite: true }, { prisa: 0.95 }).dichos.filter((q) => q.clave === 'limite').length, 0); });
test('el semaforo: tres pitidos a un segundo, el tercero agudo y en verde', () => { const p = PASOS.filter((x) => x.pitido); assert.equal(p.length, 3); assert.equal(p[1]!.ms - p[0]!.ms, 1000); assert.equal(p[2]!.ms - p[1]!.ms, 1000); assert.deepEqual([p[0]!.luz, p[1]!.luz, p[2]!.luz], ['rojo', 'rojo', 'verde']); assert.equal(p[2]!.pitido, 'agudo'); assert.ok(FIN_SALIDA > p[2]!.ms); assert.ok(sePuedeSalir(0.3) && !sePuedeSalir(5)); assert.ok(!hayQueEnsenarlo(true, true) && !hayQueEnsenarlo(false, false) && hayQueEnsenarlo(true, false)); });
test('de dia y de noche', () => { const v = (h: string) => esDeNoche(42.85, -2.67, Date.parse(h)); assert.equal(v('2026-12-28T13:00:00Z'), false); assert.equal(v('2026-12-28T17:30:00Z'), true); assert.equal(v('2026-06-21T19:00:00Z'), false); assert.equal(v('2026-06-21T21:00:00Z'), true); assert.equal(v('2026-12-28T07:00:00Z'), true); });
test('los nombres se comparan igual que en los mapas', () => { for (const [a, n, f] of JSON.parse(fs.readFileSync(path.join(DATOS, 'normaliza.json'), 'utf8'))) { assert.equal(normaliza(a), n); assert.equal(fonetica(n), f); } });
test('la peticion respeta lo que se quiere evitar', () => { const p = JSON.parse(peticion([[42, -2], [43, -2]], 'corta', { peajes: true, autopistas: true, tierra: true, ferris: true }, { rumbo: 91.4 })), a = p.costing_options.auto; assert.equal(a.use_tolls, 0); assert.equal(a.use_highways, 0); assert.equal(a.use_ferry, 0); assert.equal(a.exclude_unpaved, true); assert.equal(a.shortest, true); assert.equal(p.locations[0].heading, 91); assert.equal(JSON.parse(peticion([[42, -2], [43, -2]], 'rapida', EVITAR)).costing_options.auto.use_tolls, 0.5); });
test('la ruta de curvas no se alarga demasiado', () => { const a = lee('herrera-sur').ruta, lenta = { ...a, segundos: a.segundos * 2 }; assert.equal(eligeCurvas(a, [lenta]), null); assert.equal(eligeCurvas(a, [a]), a); });
test('el coche se desliza: ni salta ni va hacia atras', () => {
  for (const id of ['herrera-sur', 'palma-centro', 'ap68']) {
    const { ruta } = lee(id); let antes: Meta | null = null, peor = 0;
    viaje(ruta, {}, { ruido: 5 }, (e, s) => { const a = adelanta(ruta, e, antes); if (antes && s.lectura && e.situacion === 'ruta') { assert.ok(a.d >= antes.d - 0.01 || antes.d - a.d > 6, `${id}: marcha atras de ${antes.d - a.d}`); peor = Math.max(peor, metros(a.posicion, antes.posicion) - e.velocidad * 2.2); } antes = a; });
    assert.ok(peor < 14, `${id}: salta ${peor.toFixed(1)} m`);
  }
});
test('el color sigue al limite y el viento no crece sin fin', () => { const r = (k: number, l: number | null) => ritmoDe(k / 3.6, l, GUIA); assert.equal(r(89, 90), 'bien'); assert.equal(r(94, 90), 'justo'); assert.equal(r(100, 90), 'pasado'); assert.equal(r(54, 50), 'justo'); assert.equal(r(57, 50), 'pasado'); assert.equal(r(80, null), null); assert.equal(vientoDe(50 / 3.6), 0); assert.ok(vientoDe(90 / 3.6) > 0.4); assert.equal(vientoDe(120 / 3.6), vientoDe(190 / 3.6)); assert.ok(FLUIDO.segundos > 1); });
