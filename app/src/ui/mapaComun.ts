import { createContext, useContext, useMemo } from 'react';
import { estiloMapa } from './estiloMapa';
import { useTema } from './tema';
import { useEstado } from '../estado/tienda';
import { puntoEn } from '../nucleo/geo';
import type { LatLon, Ruta } from '../nucleo/tipos';
export const PonLetras = createContext('');
/** El dibujo del mapa con las zonas que hay cerca. Solo cambia si cambian las zonas o el dia y la noche. */
export function useEstilo(cerca: LatLon | null, conduciendo = false, sinSitios = false) {
  const T = useTema(), letras = useContext(PonLetras), zonas = useEstado((e) => e.zonas), ids = zonas.filter((z) => { if (!cerca) return true; const [a, b, c, d] = z.info.caja, m = 0.5; return cerca[1] > a - m && cerca[1] < c + m && cerca[0] > b - m && cerca[0] < d + m; }).map((z) => z.info.id).join();
  return useMemo(() => estiloMapa(zonas.filter((z) => ids.split(',').includes(z.info.id)).map((z) => z.fuente), T.noche, letras, conduciendo, sinSitios), [ids, T.noche, letras, conduciendo, sinSitios]);
}
const linea = (r: Ruta, a: number, b: number, paso = 4): [number, number][] => { const c: [number, number][] = []; for (let x = a; x < b; x += paso) { const p = puntoEn(r.puntos, r.acum, x); c.push([p[1], p[0]]); } const p = puntoEn(r.puntos, r.acum, b); c.push([p[1], p[0]]); return c; };
/** La ruta en trozos: los rectos con el dibujo original y cada curva aparte, con su numero, para pintarla de su color. */
export function rutaGeo(r: Ruta, conCurvas = true): GeoJSON.FeatureCollection {
  const f: GeoJSON.Feature[] = [], mete = (n: number, c: [number, number][]) => { if (c.length > 1) f.push({ type: 'Feature', properties: { n }, geometry: { type: 'LineString', coordinates: c } }); };
  const todo = (a: number, b: number): [number, number][] => { const o: [number, number][] = [], p = puntoEn(r.puntos, r.acum, a), q = puntoEn(r.puntos, r.acum, b); o.push([p[1], p[0]]); r.acum.forEach((d, i) => { if (d > a && d < b) o.push([r.puntos[i]![1], r.puntos[i]![0]]); }); o.push([q[1], q[0]]); return o; };
  if (!conCurvas) { mete(0, r.puntos.map((p) => [p[1], p[0]])); return { type: 'FeatureCollection', features: f }; }
  let d = 0; for (const c of r.curvas) { if (c.ini > d) mete(0, todo(d, c.ini)); mete(c.n, linea(r, Math.max(d, c.ini), c.fin)); d = c.fin; } if (d < r.total) mete(0, todo(d, r.total)); return { type: 'FeatureCollection', features: f };
}
export function cajaDe(rs: Ruta[]): [number, number, number, number] { let a = 180, b = 90, c = -180, d = -90; for (const r of rs) for (const p of r.puntos) { a = Math.min(a, p[1]); b = Math.min(b, p[0]); c = Math.max(c, p[1]); d = Math.max(d, p[0]); } return [a, b, c, d]; }
