import { gusto } from './curvas.ts';
import { construyeRuta, type BordeV, type ViajeV } from './ruta.ts';
import { candidatas, eligeCurvas, peticion, peticionAtributos, type Bonita, type Estilo, type Evitar } from './peticion.ts';
import type { LatLon, Ruta } from './tipos.ts';
/** El calculador de rutas: Valhalla dentro del movil, o el servidor de pruebas en el ordenador. */
export interface Motor { ruta(json: string): Promise<string>; atributos(json: string): Promise<string> }
export interface Opcion { estilo: Estilo; ruta: Ruta; curvas: number }
interface Respuesta { trip: ViajeV; alternates?: { trip: ViajeV }[] }

async function completa(m: Motor, v: ViajeV): Promise<Ruta> {
  const a: { edges: BordeV[] }[] = []; for (const l of v.legs) { try { a.push(JSON.parse(await m.atributos(peticionAtributos(l.shape)))); } catch { a.push({ edges: [] }); } }
  return construyeRuta(v, a);
}
export async function calcula(m: Motor, sitios: LatLon[], estilo: Estilo, e: Evitar, op: { rumbo?: number | null; pasando?: LatLon[]; alternativas?: number } = {}): Promise<Ruta[]> {
  const r = JSON.parse(await m.ruta(peticion(sitios, estilo, e, op))) as Respuesta & { code?: number; message?: string }, out: Ruta[] = []; if (!r.trip) throw new Error(`${r.code ?? ''} ${r.message ?? 'No path'}`);
  for (const v of [r.trip, ...(r.alternates ?? []).map((x) => x.trip)]) out.push(await completa(m, v)); return out;
}
const iguales = (a: Ruta, b: Ruta) => Math.abs(a.total - b.total) < Math.max(60, a.total * 0.004) && Math.abs(a.segundos - b.segundos) < Math.max(15, a.segundos * 0.01);

/** Las tres opciones. alLlegar va recibiendo cada una en cuanto esta, para no hacer esperar. */
export async function planifica(m: Motor, sitios: LatLon[], e: Evitar, bonitas: Bonita[], alLlegar?: (o: Opcion[]) => void): Promise<Opcion[]> {
  const o: Opcion[] = [], mete = (estilo: Estilo, ruta: Ruta) => { o.push({ estilo, ruta, curvas: ruta.curvas.length }); alLlegar?.([...o]); };
  const rapidas = await calcula(m, sitios, 'rapida', e, { alternativas: 2 }), rapida = rapidas[0]!; mete('rapida', rapida);
  try { const c = (await calcula(m, sitios, 'corta', e))[0]!; if (!iguales(c, rapida) && c.total < rapida.total) mete('corta', c); } catch { /* sin ruta corta distinta */ }
  const otras: Ruta[] = rapidas.slice(1), prueba = async (op: Parameters<typeof calcula>[4]) => { try { otras.push(...(await calcula(m, sitios, 'curvas', e, op))); } catch { /* por ahi no se puede */ } };
  await prueba({ alternativas: 2 });
  if (sitios.length === 2) { const c = candidatas(bonitas, sitios[0]!, sitios[1]!); for (const v of c) await prueba({ pasando: [v] }); if (c.length > 1) await prueba({ pasando: [c[0]!, c[1]!].sort((a, b) => Math.hypot(a[0] - sitios[0]![0], a[1] - sitios[0]![1]) - Math.hypot(b[0] - sitios[0]![0], b[1] - sitios[0]![1])) }); }
  const b = eligeCurvas(rapida, otras); if (b && !o.some((x) => iguales(x.ruta, b)) && gusto(b.curvas) > gusto(rapida.curvas) * 1.12) mete('curvas', b);
  return o;
}
