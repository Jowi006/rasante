import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { busca, categoriaDe, cercaDe, portalesDe, separaNumero, type Base } from '../app/src/nucleo/busqueda.ts';
import type { LatLon } from '../app/src/nucleo/tipos.ts';
const F = path.join(import.meta.dirname, '../paquetes/alava.db'), op = { skip: fs.existsSync(F) ? false : 'falta paquetes/alava.db' }, V: LatLon = [42.8467, -2.6716];
const base = (): Base => { const d = new DatabaseSync(F, { readOnly: true }); return { zona: 'alava', todas: async <T>(s: string, a: (string | number)[] = []) => d.prepare(s).all(...a) as T[] }; };
test('separa el numero de la calle', () => { assert.deepEqual(separaNumero('calle dato 12'), { texto: 'calle dato', numero: '12' }); assert.deepEqual(separaNumero('Avenida Gasteiz, 45, Vitoria'), { texto: 'Avenida Gasteiz, Vitoria', numero: '45' }); assert.equal(separaNumero('01001').numero, ''); assert.equal(separaNumero('A-124').numero, ''); assert.equal(separaNumero('Juan XXIII').numero, ''); assert.equal(separaNumero('portal de gamarra 1a').numero, '1A'); });
// lo que se escribe -> algo que tiene que salir entre los 3 primeros
const CASOS: [string, RegExp][] = [['laguardia', /^Laguardia/], ['guardia', /Laguardia/], ['cuchileria', /Cuchiller/], ['calle dato 12', /Dato/], ['dato 12 vitoria', /Dato/], ['plaza de la birgen blanca', /Virgen Blanca|Andre Maria Zuriaren/], ['plaza virgen blanca', /Virgen Blanca|Andre Maria Zuriaren/], ['posta kalea', /Posta/i], ['calle postas', /Posta/i],
  ['salinas de añana', /Añana/], ['gesaltza', /Añana|Gesaltza/], ['agurain', /Agurain|Salvatierra/], ['salvatierra', /Agurain|Salvatierra/], ['labastida', /Labastida/], ['bastida', /Labastida|Bastida/], ['elciego', /Elciego|Zieko/], ['amurio', /Amurrio/], ['yodio', /Laudio|Llodio/], ['llodio', /Laudio|Llodio/], ['santa cruz campezo', /Campezo|Kanpezu/],
  ['ospital txagorritxu', /Txagorritxu/i], ['jundiz', /J[uú]ndiz/i], ['mercedes benz', /Mercedes/], ['artium', /Artium/i], ['catedral santa maria', /Santa Mar[ií]a|Andre Maria/], ['buesa arena', /Buesa/], ['mendizorroza', /Mendizorro[tz]za/i], ['a-124', /A-124/], ['01008', /01008/], ['boulevard', /Boulevard|bulebarra/i], ['zaldiaran', /Zaldiaran/], ['portal de foronda 20', /Foronda/]];
for (const [q, re] of CASOS) test(`busca «${q}»`, op, async () => { const r = await busca([base()], q, V, { maximo: 6 }); assert.ok(r.slice(0, 3).some((x) => re.test(x.nombre)), r.slice(0, 5).map((x) => `${x.nombre} [${x.tipo}] ${x.puntos.toFixed(2)}`).join(' | ')); });
test('el portal lleva al portal, no a la calle', op, async () => { const r = (await busca([base()], 'calle dato 12', V))[0]!; assert.equal(r.portal, '12'); assert.ok(r.portales > 5); const p = await portalesDe(base(), r.id); assert.ok(p.some((x) => x.num === '12')); });
test('lo mas cercano, por categorias', op, async () => { for (const q of ['gasolinera', 'farmacia', 'restaurantes', 'supermercado', 'parking']) { const t = categoriaDe(q); assert.ok(t, q); const r = await cercaDe([base()], t!, V, 10); assert.ok(r.length >= 5, q); assert.ok(r.every((x, i) => !i || x.lejos >= r[i - 1]!.lejos)); assert.ok(r[0]!.lejos < 2500, q); } });
test('contesta rapido', op, async () => { const b = base(), t = performance.now(); for (const [q] of CASOS) await busca([b], q, V); const ms = (performance.now() - t) / CASOS.length; assert.ok(ms < 120, `${ms.toFixed(0)} ms por busqueda`); });
