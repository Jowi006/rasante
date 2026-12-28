import { giro, rumbo } from './geo.ts';
import type { Ruta } from './tipos.ts';
// Radares fijos que hay en la ruta. La lista (datos/radares.json) sale de OpenStreetMap: no estan todos y ninguno movil.
export type Radar = [number, number, number, number];   // latitud, longitud, limite (0: no se sabe), rumbo del coche vigilado (-1: no se sabe)
export interface RadarEnRuta { d: number; limite: number | null; clave: string }
export const RADAR = { lejos: 26, torcido: 60, cuadro: 0.01, otraVez: 400 };
let tabla: { de: readonly Radar[]; m: Map<string, Radar[]> } | null = null;
const casilla = (la: number, lo: number) => `${Math.floor(la / RADAR.cuadro)},${Math.floor(lo / RADAR.cuadro)}`;
/** Los que vigilan el sentido en el que se va, en orden. Si se pasa dos veces por el mismo, sale dos veces. */
export function enRuta(r: Ruta, radares: readonly Radar[]): RadarEnRuta[] {
  if (tabla?.de !== radares) { const m = new Map<string, Radar[]>(); for (const x of radares) { const c = casilla(x[0], x[1]); m.set(c, [...(m.get(c) ?? []), x]); } tabla = { de: radares, m }; }
  const o: (RadarEnRuta & { x: Radar; lejos: number })[] = [], K = 111195, ultimo = new Map<Radar, RadarEnRuta & { lejos: number }>();
  for (let i = 0; i < r.puntos.length - 1; i++) {
    const a = r.puntos[i]!, b = r.puntos[i + 1]!, k = K * Math.cos((a[0] * Math.PI) / 180), g = 0.0003, vistos = new Set<string>();
    for (let la = Math.floor((Math.min(a[0], b[0]) - g) / RADAR.cuadro); la <= Math.floor((Math.max(a[0], b[0]) + g) / RADAR.cuadro); la++) for (let lo = Math.floor((Math.min(a[1], b[1]) - g) / RADAR.cuadro); lo <= Math.floor((Math.max(a[1], b[1]) + g) / RADAR.cuadro); lo++) vistos.add(`${la},${lo}`);
    for (const c of vistos) for (const x of tabla.m.get(c) ?? []) {
      const ax = (a[1] - x[1]) * k, ay = (a[0] - x[0]) * K, dx = (b[1] - a[1]) * k, dy = (b[0] - a[0]) * K, l2 = dx * dx + dy * dy; if (!l2) continue;
      const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)), lejos = Math.hypot(ax + dx * t, ay + dy * t); if (lejos > RADAR.lejos || (x[3] >= 0 && Math.abs(giro(x[3], rumbo(a, b))) > RADAR.torcido)) continue;
      const d = r.acum[i]! + (r.acum[i + 1]! - r.acum[i]!) * t, u = ultimo.get(x); if (u && d - u.d < RADAR.otraVez) { if (lejos < u.lejos) { u.d = d; u.lejos = lejos; } continue; }
      const n = { d, limite: x[2] || null, clave: `${x[0]},${x[1]}`, x, lejos }; ultimo.set(x, n); o.push(n);
    }
  }
  // dos aparatos en el mismo poste (uno por carril) son un solo aviso
  return o.sort((p, q) => p.d - q.d).filter((x, i, l) => !i || x.d - l[i - 1]!.d > 60).map(({ d, limite, clave }) => ({ d, limite, clave }));
}
