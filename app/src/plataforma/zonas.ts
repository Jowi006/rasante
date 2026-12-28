import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as Viejo from 'expo-file-system/legacy';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { CATALOGO } from '../config';
import { INCLUIDA, INCLUIDA_VERSION } from './incluida';
import { DENTRO, FORMATO, type InfoZona, type Zona, type ZonaCatalogo } from './zonas.tipos';
import { recargaMotor } from './motor';
// Zonas en el movil. Cada una es un archivo .db en documentos/zonas; las piezas de rutas se sacan a documentos/rutas.
const Z = () => new Directory(Paths.document, 'zonas'), R = () => new Directory(Paths.document, 'rutas');
const ruta = (u: string) => decodeURI(u.replace('file://', '')), abiertas = new Map<string, SQLiteDatabase>();
const abre = async (id: string) => { let d = abiertas.get(id); if (!d) { d = await openDatabaseAsync(`${id}.db`, { useNewConnection: true }, ruta(Z().uri).replace(/\/$/, '')); abiertas.set(id, d); } return d; };
async function zona(id: string): Promise<Zona | null> {
  try {
    const d = await abre(id), i = Object.fromEntries((await d.getAllAsync<{ clave: string; valor: string }>('SELECT clave,valor FROM info')).map((x) => [x.clave, JSON.parse(x.valor)])) as unknown as InfoZona; if (i.formato !== FORMATO) return null; const f = new File(Z(), `${id}.db`); i.bytes = f.size ?? 0;
    return { info: i, fuente: { id, url: `mbtiles://${ruta(f.uri)}` }, base: { zona: id, todas: <T,>(sql: string, args: (string | number)[] = []) => d.getAllAsync<T>(sql, args) } };
  } catch { return null; }
}
export async function instaladas(): Promise<Zona[]> {
  Z().create({ intermediates: true, idempotent: true }); R().create({ intermediates: true, idempotent: true });
  // la zona de dentro cambia con la aplicacion: si es otra, se vuelve a poner, salvo que la haya quitado o tenga ya la comunidad entera
  const marca = new File(Z(), `alava.v${INCLUIDA_VERSION}`), dentro = new File(Z(), 'alava.db');
  if (INCLUIDA && dentro.exists && !marca.exists) { await cierra('alava'); for (const s of ['', '-wal', '-shm']) { const f = new File(Z(), `alava.db${s}`); if (f.exists) f.delete(); } }
  if (INCLUIDA && !dentro.exists && !new File(Z(), 'alava.quitada').exists) { const a = await Asset.fromModule(INCLUIDA).downloadAsync(); new File(a.localUri!).copySync(new File(Z(), 'alava.db')); await despliega('alava'); if (!marca.exists) marca.create(); }
  const o: Zona[] = []; for (const f of Z().list()) if (f instanceof File && f.name.endsWith('.db')) { const z = await zona(f.name.slice(0, -3)); if (z) o.push(z); } return o.sort((a, b) => a.info.nombre.localeCompare(b.info.nombre));
}
/** Saca las piezas de rutas del paquete y las borra de dentro, para no guardarlas dos veces. */
async function despliega(id: string) {
  const d = await abre(id);
  for (const { nombre } of await d.getAllAsync<{ nombre: string }>('SELECT nombre FROM rutas WHERE datos IS NOT NULL')) {
    const p = nombre.split('/'), dir = new Directory(R(), ...p.slice(0, -1)), f = new File(dir, p[p.length - 1]!);
    if (!f.exists) { const x = await d.getFirstAsync<{ datos: Uint8Array }>('SELECT datos FROM rutas WHERE nombre=?', [nombre]); dir.create({ intermediates: true, idempotent: true }); f.write(x!.datos); }
  }
  await d.execAsync('UPDATE rutas SET datos=NULL; VACUUM;'); await recargaMotor();
}
export async function catalogo(): Promise<ZonaCatalogo[]> { if (!CATALOGO) return []; const r = await fetch(CATALOGO); if (!r.ok) throw new Error(`Catalogo: ${r.status}`); return (await r.json()) as ZonaCatalogo[]; }
export async function instala(z: ZonaCatalogo, avance: (p: number) => void): Promise<void> {
  const tmp = `${Paths.cache.uri.replace(/\/?$/, '/')}${z.id}.descarga`, t = Viejo.createDownloadResumable(z.url, tmp, {}, (p) => avance(p.totalBytesWritten / Math.max(1, p.totalBytesExpectedToWrite)));
  const r = await t.downloadAsync(); if (!r || r.status >= 400) throw new Error('No se ha podido descargar'); const f = new File(r.uri); if (z.bytes && Math.abs((f.size ?? 0) - z.bytes) > 4096) { f.delete(); throw new Error('La descarga ha llegado incompleta'); }
  // Todas las zonas tienen que ser de la misma edicion: comparten piezas de rutas en los bordes
  const otras = (await instaladas()).filter((x) => x.info.edicion !== z.edicion && x.info.id !== z.id && DENTRO[x.info.id] !== z.id); if (otras.length) { f.delete(); throw new Error(`EDICION:${otras.map((x) => x.info.id).join(',')}`); }
  // Primero fuera lo viejo, con sus piezas de rutas: si no, se quedarian las de la edicion anterior
  for (const id of [z.id, ...Object.keys(DENTRO).filter((x) => DENTRO[x] === z.id)]) if (new File(Z(), `${id}.db`).exists) await quita(id);
  f.moveSync(new File(Z(), `${z.id}.db`)); await despliega(z.id);
}
const cierra = async (id: string) => { const d = abiertas.get(id); if (d) { abiertas.delete(id); await d.closeAsync(); } };
export async function quita(id: string): Promise<void> {
  const mias = (await (await abre(id)).getAllAsync<{ nombre: string }>('SELECT nombre FROM rutas')).map((x) => x.nombre), otras = new Set<string>();
  for (const z of await instaladas()) if (z.info.id !== id) for (const x of await z.base.todas<{ nombre: string }>('SELECT nombre FROM rutas')) otras.add(x.nombre);
  for (const n of mias) if (!otras.has(n)) { const f = new File(R(), ...n.split('/')); if (f.exists) f.delete(); }
  await cierra(id); for (const s of ['', '-wal', '-shm']) { const f = new File(Z(), `${id}.db${s}`); if (f.exists) f.delete(); } if (id === 'alava') { const m = new File(Z(), 'alava.quitada'); if (!m.exists) m.create(); } await recargaMotor();
}
export const libre = async (): Promise<number> => Viejo.getFreeDiskStorageAsync();
