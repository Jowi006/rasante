import { destino, puntoEn, rumboEn } from './geo.ts';
import type { Estado } from './guia.ts';
import type { LatLon, Ruta } from './tipos.ts';
// Para que el coche se deslice en vez de ir a saltos. La senal llega una vez por segundo: el dibujo apunta a donde estara el coche un poco
// despues, siguiendo la carretera, y llega alli a velocidad constante. Cuando entra otra lectura, vuelve a apuntar sin haberse parado.
export const FLUIDO = { segundos: 1.6, salto: 40 };
export interface Meta { posicion: LatLon; rumbo: number; d: number; ruta: Ruta }
export function adelanta(ruta: Ruta, g: Estado, antes: Meta | null): Meta {
  const s = FLUIDO.segundos, v = g.velocidad;
  if (g.situacion === 'fuera') return { posicion: v > 1 ? destino(g.posicion, g.rumbo, v * s) : g.posicion, rumbo: g.rumbo, d: -1, ruta };
  let d = Math.min(ruta.total, g.d + (v > 0.6 ? v * s : 0));
  // al frenar la meta se quedaria detras de lo ya dibujado: se espera ahi en vez de dar marcha atras
  if (antes && antes.ruta === ruta && antes.d > d && antes.d - d < Math.min(FLUIDO.salto, 6 + v * s)) d = antes.d;
  return { posicion: puntoEn(ruta.puntos, ruta.acum, d), rumbo: rumboEn(ruta.puntos, ruta.acum, d, 9), d, ruta };
}
/** Velocidad respecto al limite de la via. Sin limite conocido no se opina. */
export type Ritmo = 'bien' | 'justo' | 'pasado';
export function ritmoDe(velocidad: number, limite: number | null, sobre: { sobreLimite: number; sobreLimiteTanto: number }): Ritmo | null {
  if (!limite) return null; const k = Math.round(velocidad * 3.6); return k <= limite ? 'bien' : k <= limite + Math.max(sobre.sobreLimite, limite * sobre.sobreLimiteTanto) ? 'justo' : 'pasado';
}
/** Viento de los lados, de 0 a 1. Se nota a partir de 60 km/h y a 120 ya no crece mas. */
export const vientoDe = (velocidad: number): number => Math.max(0, Math.min(1, (velocidad * 3.6 - 60) / 60));
