import type { LatLon } from './tipos.ts';
const RT = 6371008.8, RAD = Math.PI / 180;

export function metros(a: LatLon, b: LatLon): number {
  const x = (b[1] - a[1]) * RAD * Math.cos(((a[0] + b[0]) / 2) * RAD), y = (b[0] - a[0]) * RAD;
  return Math.hypot(x, y) * RT;
}
/** Rumbo en grados: 0 norte, 90 este. */
export function rumbo(a: LatLon, b: LatLon): number {
  const g = Math.atan2((b[1] - a[1]) * Math.cos(((a[0] + b[0]) / 2) * RAD), b[0] - a[0]) / RAD;
  return (g + 360) % 360;
}
/** Diferencia de b respecto a a, entre -180 y 180. Positiva: hacia la derecha. */
export const giro = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180;

export function descifra(s: string, precision = 1e6): LatLon[] {
  const out: LatLon[] = []; let i = 0, la = 0, lo = 0;
  const lee = () => { let r = 0, b = 0, c: number; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << b; b += 5; } while (c >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { la += lee(); lo += lee(); out.push([la / precision, lo / precision]); }
  return out;
}
export function acumula(p: LatLon[]): number[] { const a = [0]; for (let i = 1; i < p.length; i++) a.push(a[i - 1]! + metros(p[i - 1]!, p[i]!)); return a; }

/** Indice del trozo que contiene la distancia d (busqueda por mitades). */
export function indiceEn(acum: number[], d: number): number {
  let a = 0, b = acum.length - 2; if (b < 0) return 0;
  while (a < b) { const m = (a + b + 1) >> 1; if (acum[m]! <= d) a = m; else b = m - 1; }
  return a;
}
export function puntoEn(p: LatLon[], acum: number[], d: number): LatLon {
  if (p.length < 2) return p[0]!;
  const i = indiceEn(acum, d), l = acum[i + 1]! - acum[i]!, t = l > 0 ? Math.min(1, Math.max(0, (d - acum[i]!) / l)) : 0;
  return [p[i]![0] + (p[i + 1]![0] - p[i]![0]) * t, p[i]![1] + (p[i + 1]![1] - p[i]![1]) * t];
}
export function rumboEn(p: LatLon[], acum: number[], d: number, k = 8): number {
  const T = acum[acum.length - 1]!; return rumbo(puntoEn(p, acum, Math.max(0, d - k)), puntoEn(p, acum, Math.min(T, d + k)));
}
export function destino(o: LatLon, g: number, m: number): LatLon {
  return [o[0] + (m * Math.cos(g * RAD)) / RT / RAD, o[1] + (m * Math.sin(g * RAD)) / RT / RAD / Math.cos(o[0] * RAD)];
}
/** Punto de la linea mas cercano a q entre las distancias desde y hasta. */
export function proyecta(p: LatLon[], acum: number[], q: LatLon, desde: number, hasta: number): { d: number; lejos: number; rumbo: number } {
  const k = Math.cos(q[0] * RAD) * RAD * RT, ky = RAD * RT;
  let mejor = { d: desde, lejos: Infinity, rumbo: 0 };
  for (let i = indiceEn(acum, desde); i < p.length - 1 && acum[i]! <= hasta; i++) {
    const a = p[i]!, b = p[i + 1]!, ax = (a[1] - q[1]) * k, ay = (a[0] - q[0]) * ky, bx = (b[1] - q[1]) * k, by = (b[0] - q[0]) * ky;
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; if (!l2) continue;
    const l = acum[i + 1]! - acum[i]!;
    const t0 = l ? Math.max(0, (desde - acum[i]!) / l) : 0, t1 = l ? Math.min(1, (hasta - acum[i]!) / l) : 1;
    const t = Math.min(t1, Math.max(t0, -(ax * dx + ay * dy) / l2)), lejos = Math.hypot(ax + dx * t, ay + dy * t);
    if (lejos < mejor.lejos) mejor = { d: acum[i]! + l * t, lejos, rumbo: ((Math.atan2(dx, dy) / RAD) + 360) % 360 };
  }
  return mejor;
}
