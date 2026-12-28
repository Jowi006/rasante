import { SERVIDOR } from '../config';
import type { InfoZona, Zona, ZonaCatalogo } from './zonas.tipos';
const una = (i: InfoZona): Zona => ({ info: i, fuente: { id: i.id, tiles: [`${SERVIDOR}/mapa/${i.id}/{z}/{x}/{y}.pbf`] }, base: { zona: i.id, todas: async <T,>(sql: string, args: (string | number)[] = []) => { const r = await fetch(`${SERVIDOR}/sql/${i.id}`, { method: 'POST', body: JSON.stringify({ sql, args }) }); if (!r.ok) throw new Error(await r.text()); return (await r.json()) as T[]; } } });
export async function instaladas(): Promise<Zona[]> { return ((await (await fetch(`${SERVIDOR}/zonas`)).json()) as InfoZona[]).map(una); }
/** En el ordenador no se descarga nada: se ensena un catalogo de ejemplo para ver la pantalla. Baleares y Pais Vasco, medidas; las demas, calculadas a ojo. */
export async function catalogo(): Promise<ZonaCatalogo[]> {
  const N: [string, string, number][] = [['andalucia', 'Andalucía', 297.6e6], ['aragon', 'Aragón', 143.685e6], ['asturias', 'Asturias', 54.715e6], ['canarias', 'Canarias', 90.675e6], ['cantabria', 'Cantabria', 53.01e6], ['castilla-la-mancha', 'Castilla-La Mancha', 159.65e6], ['castilla-y-leon', 'Castilla y León', 266.6e6], ['cataluna', 'Cataluña', 407.65e6], ['ceuta', 'Ceuta', 0.93e6], ['madrid', 'Comunidad de Madrid', 127.72e6], ['comunitat-valenciana', 'Comunitat Valenciana', 210.8e6], ['extremadura', 'Extremadura', 59.83e6], ['galicia', 'Galicia', 167.4e6], ['baleares', 'Illes Balears', 61.1328e6], ['la-rioja', 'La Rioja', 21.7e6], ['melilla', 'Melilla', 1.24e6], ['navarra', 'Navarra', 56.11e6], ['pais-vasco', 'País Vasco', 104.419e6], ['murcia', 'Región de Murcia', 52.545e6]];
  return N.map(([id, nombre, bytes]) => ({ id, nombre, bytes, edicion: '', url: '' }));
}
export async function instala(_z: ZonaCatalogo, _avance: (p: number) => void): Promise<void> { throw new Error('En el ordenador no se descargan zonas'); }
export async function quita(_id: string): Promise<void> { /* nada */ }
export const libre = async (): Promise<number> => 64e9;
