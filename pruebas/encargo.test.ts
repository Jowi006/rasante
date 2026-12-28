import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { calcula } from '../app/src/nucleo/planifica.ts';
import { EVITAR } from '../app/src/nucleo/peticion.ts';
import { entiende, esEncargo, guardado, resuelve } from '../app/src/nucleo/encargo.ts';
// frase -> destino, paradas. Sin mayusculas ni comas, que es como las devuelve el microfono.
const F: [string, string, string[]][] = [
  ['quiero ir a murgia pero antes quiero pasar por la gasolinera y por la casa de mi tio', 'murgia', ['la gasolinera', 'la casa de mi tio']],
  ['Quiero ir a Murgia, pero antes quiero pasar por la gasolinera y por la casa de mi tío.', 'murgia', ['la gasolinera', 'la casa de mi tío']],
  ['llévame a murgia', 'murgia', []], ['murgia', 'murgia', []], ['llévame a casa', 'casa', []], ['oye rasante llévame al trabajo por favor', 'trabajo', []],
  ['llévame a laguardia pasando por una gasolinera', 'laguardia', ['una gasolinera']], ['a laguardia pasando por la farmacia y por el trabajo', 'laguardia', ['la farmacia', 'el trabajo']],
  ['primero a la gasolinera y luego a murgia', 'murgia', ['la gasolinera']], ['pasa por la gasolinera y luego llévame a murgia', 'murgia', ['la gasolinera']],
  ['quiero pasar por casa de mi tío antes de ir a murgia', 'murgia', ['casa de mi tío']], ['después de pasar por la farmacia quiero ir a casa', 'casa', ['la farmacia']],
  ['vamos a casa de mi abuela y después a amurrio', 'amurrio', ['casa de mi abuela']], ['voy a llodio y luego a casa', 'casa', ['llodio']],
  ['quiero echar gasolina y luego ir a amurrio', 'amurrio', ['una gasolinera']], ['tengo que repostar antes de ir a llodio', 'llodio', ['una gasolinera']], ['llévame a laguardia y antes quiero echar gasolina', 'laguardia', ['una gasolinera']],
  ['quiero ir a comer a laguardia', 'un restaurante en laguardia', []], ['voy a comer a casa de mi abuela', 'casa de mi abuela', []], ['quiero ir a comer y luego a casa', 'casa', ['un restaurante']], ['quiero ir a murgia pero antes comer algo', 'murgia', ['un restaurante']], ['quiero ir a bilbao pero antes tengo que pasar por el trabajo y luego por la farmacia', 'bilbao', ['el trabajo', 'la farmacia']], ['ir a murgia antes gasolinera', 'murgia', ['gasolinera']], ['vamos a ver a mi abuela', 'mi abuela', []], ['quiero ir a vitoria a la calle dato 12', 'calle dato 12, vitoria', []], ['quiero ir a la gasolinera', 'la gasolinera', []],
  ['vamos a salvatierra parando en la farmacia y en el supermercado', 'salvatierra', ['la farmacia', 'el supermercado']],
  ['necesito ir al hospital de txagorritxu', 'hospital de txagorritxu', []], ['calle dato 12', 'calle dato 12', []], ['quiero ir a la calle ramón y cajal', 'la calle ramón y cajal', []],
  ['quiero ir a murgia pero de camino quiero parar en una gasolinera', 'murgia', ['una gasolinera']], ['quiero ir a murgia pasando antes por la gasolinera', 'murgia', ['la gasolinera']],
  ['hazme una ruta a labastida con parada en laguardia', 'labastida', ['laguardia']], ['quiero recoger a mi hermano y luego ir a vitoria', 'vitoria', ['mi hermano']],
  ['vamos a murgia pero primero a la gasolinera y luego a casa de mi tío', 'murgia', ['la gasolinera', 'casa de mi tío']], ['me puedes llevar a murgia', 'murgia', []], ['murgia pasando por la gasolinera', 'murgia', ['la gasolinera']],
];
for (const [f, d, p] of F) test(`entiende «${f}»`, () => { const e = entiende(f); assert.deepEqual({ d: e.destino?.replace(/^(la|el) (?=trab|hosp)/, ''), p: e.paradas }, { d, p }); });
test('entiende que evitar y que estilo', () => { const e = entiende('llévame a bilbao sin peajes y por carretera de curvas'); assert.equal(e.destino, 'bilbao'); assert.deepEqual(e.evitar, ['peajes']); assert.equal(e.estilo, 'curvas'); });
test('un nombre suelto no es un encargo', () => { for (const x of ['calle dato 12', 'plaza de la virgen blanca', 'hospital de txagorritxu', 'calle ramon y cajal', 'salinas de añana', 'mercedes benz']) assert.ok(!esEncargo(x), x); for (const x of ['llévame a murgia', 'murgia pasando por la gasolinera']) assert.ok(esEncargo(x), x); });
test('encuentra los sitios guardados por como se dicen', () => { const g = (nombre: string) => ({ nombre, detalle: '', punto: [0, 0] as [number, number], tipo: 'portal' }), l = [g('Casa de mi tío'), g('Abuela'), g('Gimnasio')]; assert.equal(guardado('la casa de mi tio', l)?.nombre, 'Casa de mi tío'); assert.equal(guardado('casa de mi abuela', l)?.nombre, 'Abuela'); assert.equal(guardado('el gimnasio', l)?.nombre, 'Gimnasio'); assert.equal(guardado('casa de mi prima', l), null); assert.equal(guardado('casa', l), null); });
// Con el mapa y las rutas de verdad (hace falta el servidor de pruebas en marcha)
const U = process.env.RASANTE_SERVIDOR ?? 'http://127.0.0.1:8765', B = path.join(import.meta.dirname, '../paquetes/alava.db'), hay = fs.existsSync(B) && await fetch(U + '/zonas').then((r) => r.ok).catch(() => false), op = { skip: hay ? false : 'servidor apagado' };
const pide = async (q: string, b: string) => { const r = await fetch(U + q, { method: 'POST', body: b }), t = await r.text(); if (!r.ok) throw new Error(t); return t; }, motor = { ruta: (j: string) => pide('/route', j), atributos: (j: string) => pide('/trace_attributes', j) };
const db = hay ? new DatabaseSync(B, { readOnly: true }) : null, V: [number, number] = [42.8467, -2.6716], sitio = (nombre: string, punto: [number, number]) => ({ nombre, detalle: '', punto, tipo: 'portal' });
const mundo = { bases: [{ zona: 'alava', todas: async <T>(s: string, a: (string | number)[] = []) => db!.prepare(s).all(...a) as T[] }], motor, aqui: V, evitar: EVITAR, casa: sitio('Calle Postas, 5', [42.8475, -2.67]), trabajo: null, favoritos: [sitio('Casa de mi tío', [42.8545, -2.7005])], recientes: [] };
const plan = async (f: string) => { const p = await resuelve(mundo, entiende(f), (l) => l.tipo); return [...p.paradas, p.destino!]; };
test('el viaje entero: gasolinera de camino, casa de mi tio y Murgia', op, async () => { const p = await plan('quiero ir a murgia pero antes quiero pasar por la gasolinera y por la casa de mi tio'); assert.equal(p.length, 3); assert.equal(p[0]!.sitio!.tipo, 'gasolinera'); assert.equal(p[1]!.sitio!.nombre, 'Casa de mi tío'); assert.match(p[2]!.sitio!.nombre, /Murg/); assert.equal(p[2]!.sitio!.tipo, 'pueblo');
  const min = async (l: [number, number][]) => (await calcula(motor, l, 'rapida', EVITAR))[0]!.segundos / 60; assert.ok(await min([V, p[0]!.sitio!.punto, p[1]!.sitio!.punto]) - await min([V, p[1]!.sitio!.punto]) < 6, 'la gasolinera no pilla de camino'); });
test('pregunta lo que no sabe en vez de inventarselo', op, async () => { const f = async (x: string) => (await plan(x)).map((p) => p.falta ?? (p.duda ? 'duda' : 'ok')); assert.deepEqual(await f('llévame al trabajo pasando por casa de mi prima'), ['guardar', 'trabajo']); assert.deepEqual(await f('llévame a barcelona'), ['mapa']); assert.deepEqual(await f('quiero ir a xurxulandia'), ['buscar']); assert.deepEqual(await f('voy al eroski y luego a casa'), ['ok', 'ok']); });
test('una gasolinera no es un taller ni un enchufe', op, async () => { const { cercaDe } = await import('../app/src/nucleo/busqueda.ts'); for (const x of await cercaDe(mundo.bases, ['gasolinera'], V, 200)) assert.doesNotMatch(x.nombre, /taller|frenos|recarga|wenea|zunder|charging/i); });
test('las gasolineras se llaman como las llamaria una persona', async () => { const { nombreClaro } = await import('../app/src/nucleo/busqueda.ts'); for (const [a, b] of [['CEPSA', 'Cepsa'], ['Cepsa', 'Cepsa'], ['CRED PORTAL DE CASTILLA', 'Gasolinera Portal de Castilla'], ['E.S. RUIZ, S.A.', 'Gasolinera Ruiz'], ['Estación de Servicio Repsol', 'Repsol'], ['ESASA', 'Gasolinera Esasa'], ['BP', 'BP'], ['Station BEROIL', 'Beroil'], ['Gasolinera', 'Gasolinera']]) assert.equal(nombreClaro('gasolinera', a!), b); assert.equal(nombreClaro('tienda', 'E.S. RUIZ, S.A.'), 'E.S. RUIZ, S.A.'); });
