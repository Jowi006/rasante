import { destino, puntoEn, rumboEn } from './geo.ts';
import { tramoEn } from './ruta.ts';
import type { Lectura } from './guia.ts';
import type { Ruta } from './tipos.ts';
// Recorre una ruta sin salir de casa. Imita un movil de verdad: baila unos metros, pierde la senal en los tuneles y se puede hacer que se equivoque.
export interface OpcionesSim { cada?: number; ruido?: number; prisa?: number; sinSenal?: [number, number][]; seSaleEn?: number; semilla?: number; perderEnTuneles?: boolean; desde?: number; entraEn?: { d: number; lejos: number; segundos: number } }
const azar = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

/** Velocidad razonable en ese punto (m/s): la del limite, frenando para curvas, cruces y rotondas. */
export function velocidadEn(r: Ruta, d: number, prisa = 1): number {
  const t = tramoEn(r, d); let v = (t.limite ?? (t.via === 'autopista' ? 120 : t.via === 'ciudad' ? 30 : 80)) * 0.95; if (t.rotonda) v = Math.min(v, 28); if (t.tierra) v = Math.min(v, 25);
  let ms = (v / 3.6) * prisa; const frena = (en: number, a: number) => { const f = en - d; if (f > -15 && f < 220) ms = Math.min(ms, Math.sqrt(a * a + 2 * 1.6 * Math.max(0, f))); };
  for (const c of r.curvas) { if (c.fin < d) continue; if (c.ini > d + 220) break; const vc = Math.min(33, Math.sqrt(2.6 * (c.radio + 4))); if (d >= c.ini) ms = Math.min(ms, vc); else frena(c.ini, vc); }
  for (const m of r.maniobras) { if (m.d < d - 15 || m.d > d + 220) continue; if (m.clase === 'giro') frena(m.d, m.n <= 3 ? 5 : 9); else if (m.clase === 'rotonda') frena(m.d, 7); else if (m.clase === 'meta' || m.clase === 'parada') frena(m.d, 2); }
  return Math.max(2, ms);
}
export function* recorre(r: Ruta, op: OpcionesSim = {}): Generator<{ t: number; d: number; lectura: Lectura | null }> {
  const cada = op.cada ?? 1, z = azar(op.semilla ?? 7), ruido = op.ruido ?? 4; let d = op.desde ?? 0, v = 0, t = 0, ex = 0, ey = 0; let fuera: { p: [number, number]; g: number } | null = null;
  let entrado = false;
  while (d < r.total - 1) {
    // se mete en la gasolinera: deja la calle antes de la parada, espera alli y vuelve a salir
    if (op.entraEn && !entrado && d >= op.entraEn.d) { entrado = true; v = 0; const { lejos, segundos } = op.entraEn, a = puntoEn(r.puntos, r.acum, d), g = rumboEn(r.puntos, r.acum, d) + 70, n = Math.ceil(lejos / 5); for (let i = 1; i <= n * 2 + segundos; i++) { t += 1; const k = i <= n ? i : i > n + segundos ? 2 * n + segundos - i : n, q = destino(a, g, (lejos * k) / n), quieto = i > n && i <= n + segundos; yield { t, d, lectura: { lat: q[0], lon: q[1], precision: 6, velocidad: quieto ? 0 : 5, rumbo: quieto ? null : (i <= n ? g + 360 : g + 180) % 360, t } }; } }
    v += Math.max(-4 * cada, Math.min(2 * cada, velocidadEn(r, d, op.prisa) - v)); t += cada; d = Math.min(r.total, d + v * cada);
    if (op.seSaleEn !== undefined && !fuera && d >= op.seSaleEn) { const p = puntoEn(r.puntos, r.acum, d); fuera = { p: [p[0], p[1]], g: rumboEn(r.puntos, r.acum, d) + 75 }; }
    if (fuera) fuera.p = destino(fuera.p, fuera.g, v * cada) as [number, number];
    ex = ex * 0.85 + (z() - 0.5) * ruido; ey = ey * 0.85 + (z() - 0.5) * ruido;
    const p = fuera ? fuera.p : puntoEn(r.puntos, r.acum, d), g = fuera ? fuera.g : rumboEn(r.puntos, r.acum, d);
    const muda = (op.sinSenal ?? []).some(([a, b]) => d >= a && d <= b) || ((op.perderEnTuneles ?? true) && tramoEn(r, d).tunel);
    const q = destino(destino(p, 0, ey), 90, ex);
    yield { t, d, lectura: muda ? null : { lat: q[0], lon: q[1], precision: 5 + Math.abs(ex), velocidad: Math.max(0, v + (z() - 0.5) * 0.4), rumbo: (g + (z() - 0.5) * 8 + 360) % 360, t } };
  }
  for (let i = 0; i < 5; i++) { t += cada; const p = r.puntos[r.puntos.length - 1]!; yield { t, d: r.total, lectura: { lat: p[0], lon: p[1], precision: 5, velocidad: 0, rumbo: null, t } }; }
}
