import { puntoEn, rumboEn } from '../nucleo/geo';
import type { Curva, Maniobra, Ruta } from '../nucleo/tipos';
// La flecha de cada nota tiene la forma verdadera de la carretera en ese punto, girada para que se entre desde abajo.
export interface Dibujo { linea: string; punta: string }
export function flechaDe(r: Ruta, desde: number, hasta: number): Dibujo {
  const a = Math.max(0, desde), b = Math.min(r.total, hasta), h = (rumboEn(r.puntos, r.acum, a + 4, 5) * Math.PI) / 180, o = puntoEn(r.puntos, r.acum, a), k = Math.cos((o[0] * Math.PI) / 180) * 111320; let q: [number, number][] = [];
  for (let d = a; d <= b; d += Math.max(3, (b - a) / 40)) { const p = puntoEn(r.puntos, r.acum, d), x = (p[1] - o[1]) * k, y = (p[0] - o[0]) * 110574; q.push([x * Math.cos(h) - y * Math.sin(h), -(x * Math.sin(h) + y * Math.cos(h))]); }
  if (q.length < 3) return recta(0);
  const X = q.map((p) => p[0]), Y = q.map((p) => p[1]), W = Math.max(...X) - Math.min(...X), H = Math.max(...Y) - Math.min(...Y), e = Math.min(56 / Math.max(W, 1), 60 / Math.max(H, 1)), cx = (Math.max(...X) + Math.min(...X)) / 2, cy = (Math.max(...Y) + Math.min(...Y)) / 2;
  q = q.map(([x, y]) => [50 + (x - cx) * e, 50 + (y - cy) * e]); const z = q[q.length - 1]!, u = q[Math.max(0, q.length - 4)]!; return { linea: 'M' + q.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L'), punta: punta(z, Math.atan2(z[1] - u[1], z[0] - u[0])) };
}
const punta = (z: [number, number], g: number, t = 14) => { const p = (a: number) => `${(z[0] + Math.cos(g + a) * t * 1.41).toFixed(1)} ${(z[1] + Math.sin(g + a) * t * 1.41).toFixed(1)}`; return `M${p(Math.PI * 0.75)}L${z[0].toFixed(1)} ${z[1].toFixed(1)}L${p(-Math.PI * 0.75)}`; };
/** Flecha esquematica de un cruce: g grados, + derecha. */
export function recta(g: number): Dibujo { const a = (g * Math.PI) / 180 - Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a), x = 50 - dx * 14, z: [number, number] = [x + dx * 36, 54 + dy * 36]; return { linea: `M${x} 84V${54 + 0.01}L${z[0].toFixed(1)} ${z[1].toFixed(1)}`, punta: punta(z, a) }; }
export const flechaDeCurva = (r: Ruta, c: Curva): Dibujo => flechaDe(r, c.ini - 26, c.fin + 20);
const GRADOS = [0, 150, 118, 88, 48, 28, 0];
export function flechaDeManiobra(r: Ruta, m: Maniobra): Dibujo {
  if (m.cambioDeSentido) return { linea: 'M66 84V42a16 16 0 0 0-32 0V66', punta: 'M20 54 34 68 48 54' };
  if (m.clase === 'rotonda') return flechaDe(r, m.d - 22, m.fin + 24);
  if (m.clase === 'desvio' || m.clase === 'incorporacion') return m.lado === 'izquierda' ? { linea: 'M62 84V60C62 44 38 44 38 20', punta: 'M24 34 38 20 52 34' } : { linea: 'M38 84V60C38 44 62 44 62 20', punta: 'M48 34 62 20 76 34' };
  return recta((m.lado === 'izquierda' ? -1 : 1) * GRADOS[m.n]!);
}
