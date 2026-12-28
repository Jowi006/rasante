import { gusto } from './curvas.ts';
import { metros } from './geo.ts';
import type { LatLon, Ruta } from './tipos.ts';
// Que se le pide al calculador de rutas (Valhalla) y como se elige entre lo que devuelve.
export interface Evitar { peajes: boolean; autopistas: boolean; tierra: boolean; ferris: boolean }
export const EVITAR: Evitar = { peajes: false, autopistas: false, tierra: true, ferris: false };
export type Estilo = 'rapida' | 'corta' | 'curvas';
export interface Bonita { la1: number; lo1: number; lam: number; lom: number; la2: number; lo2: number; km: number; puntos: number }

export function peticion(sitios: LatLon[], estilo: Estilo, e: Evitar, op: { rumbo?: number | null; pasando?: LatLon[]; alternativas?: number } = {}): string {
  const loc: object[] = sitios.map((s, i) => ({ lat: s[0], lon: s[1], type: 'break', ...(i === 0 && op.rumbo != null ? { heading: Math.round(op.rumbo), heading_tolerance: 60 } : {}), ...(i === sitios.length - 1 ? { preferred_side: 'either' } : {}) }));
  if (op.pasando?.length) loc.splice(1, 0, ...op.pasando.map((s) => ({ lat: s[0], lon: s[1], type: 'through', radius: 40 })));
  const auto: Record<string, unknown> = { use_tolls: e.peajes ? 0 : 0.5, use_highways: e.autopistas ? 0 : estilo === 'curvas' ? 0.05 : 1, use_ferry: e.ferris ? 0 : 0.5, use_tracks: 0, use_living_streets: estilo === 'curvas' ? 0 : 0.1, country_crossing_penalty: 0 };
  if (e.tierra) auto.exclude_unpaved = true; if (estilo === 'corta') auto.shortest = true;
  return JSON.stringify({ locations: loc, costing: 'auto', costing_options: { auto }, language: 'es-ES', units: 'kilometers', ...(op.alternativas && sitios.length === 2 && !op.pasando?.length ? { alternates: op.alternativas } : {}) });
}
export const peticionAtributos = (shape: string): string => JSON.stringify({ encoded_polyline: shape, costing: 'auto', shape_match: 'edge_walk', filters: { action: 'include', attributes: ['edge.names', 'edge.speed_limit', 'edge.road_class', 'edge.tunnel', 'edge.use', 'edge.density', 'edge.roundabout', 'edge.begin_shape_index', 'edge.end_shape_index', 'edge.unpaved', 'edge.toll'] } });

/** Limites de la ruta de curvas: bonita, pero sin alargarse demasiado. */
export const CURVAS = { masTiempo: 1.4, masMinutos: 6, masKm: 1.45, candidatas: 5 };
/** Carreteras bonitas que pillan de camino, de mejor a peor. */
export function candidatas(b: Bonita[], o: LatLon, d: LatLon): LatLon[] {
  const recta = metros(o, d); if (recta < 3000) return [];
  const v = b.map((x) => { const m: LatLon = [x.lam, x.lom], rodeo = (metros(o, m) + metros(m, d)) / recta; return { m, v: rodeo > 1.35 ? 0 : (x.puntos / Math.sqrt(x.km + 1)) * (1.5 - rodeo) }; }).filter((x) => x.v > 0).sort((p, q) => q.v - p.v), out: LatLon[] = [];
  for (const x of v) { if (out.length >= CURVAS.candidatas) break; if (out.every((y) => metros(y, x.m) > 2500)) out.push(x.m); } return out;
}
/** Entre varias, la que mas se disfruta sin pasarse de tiempo ni de kilometros respecto a la rapida. */
export function eligeCurvas(rapida: Ruta, otras: Ruta[]): Ruta | null {
  const tope = Math.max(rapida.segundos * CURVAS.masTiempo, rapida.segundos + CURVAS.masMinutos * 60), nota = (r: Ruta) => gusto(r.curvas) * Math.min(1, 1.6 - (0.6 * r.total) / Math.max(1, rapida.total * 1.2));
  const v = otras.filter((r) => r.segundos <= tope && r.total <= rapida.total * CURVAS.masKm + 1500 && !repite(r)).sort((p, q) => nota(q) - nota(p));
  return v[0] && gusto(v[0].curvas) >= gusto(rapida.curvas) ? v[0] : null;
}
/** Una ruta que va a un sitio y vuelve por el mismo trozo no es bonita, es un error. */
export function repite(r: Ruta): boolean {
  const v = new Set<string>(); let mal = 0, u = -1e9;
  for (let i = 0; i < r.puntos.length; i++) { if (r.acum[i]! - u < 40) continue; u = r.acum[i]!; const p = r.puntos[i]!, k = `${Math.round(p[0] * 4000)},${Math.round(p[1] * 3000)}`; if (v.has(k)) mal++; v.add(k); }
  return mal > 12;
}
