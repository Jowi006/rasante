import { metros } from './geo.ts';
import type { LatLon } from './tipos.ts';
// Precios y horarios de las gasolineras, de la lista publica del Ministerio. Se baja entera: nadie sabe por cual se pregunta.
export type Combustible = 'g95' | 'g98' | 'diesel' | 'glp';
export const COMBUSTIBLES: [Combustible, string][] = [['g95', '95'], ['g98', '98'], ['diesel', 'Diésel'], ['glp', 'GLP']];
export type Surtidor = [number, number, number, number, number, number, string];   // latitud, longitud, 95, 98, diesel, glp (0: no hay), horario
export interface Precios { cuando: number; lista: Surtidor[] }
const num = (t: unknown) => { const n = parseFloat(String(t ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
/** De los 12 MB del Ministerio, lo justo. Fuera las que no venden al publico. */
export function compacta(j: { ListaEESSPrecio?: Record<string, string>[] }, cuando: number): Precios {
  const lista: Surtidor[] = []; for (const x of j.ListaEESSPrecio ?? []) { const la = num(x.Latitud), lo = num(x['Longitud (WGS84)']); if (x['Tipo Venta'] !== 'P' || la < 27 || la > 44.5 || !lo) continue; const p = [num(x['Precio Gasolina 95 E5']) || num(x['Precio Gasolina 95 E10']), num(x['Precio Gasolina 98 E5']) || num(x['Precio Gasolina 98 E10']), num(x['Precio Gasoleo A']), num(x['Precio Gases licuados del petróleo'])] as const; lista.push([la, lo, ...p, x.Horario ?? '']); }
  if (lista.length < 5000) throw new Error('La lista de precios ha llegado incompleta'); return { cuando, lista: lista.sort((a, b) => a[0] - b[0]) };
}
/** La de la lista que esta en ese punto, si hay alguna a menos de `tope` metros. */
export function surtidorEn(p: Precios | null, q: LatLon, tope = 130): Surtidor | null {
  if (!p) return null; const g = tope / 111000; let a = 0, b = p.lista.length; while (a < b) { const m = (a + b) >> 1; if (p.lista[m]![0] < q[0] - g) a = m + 1; else b = m; }
  let mejor: Surtidor | null = null, d = tope; for (; a < p.lista.length && p.lista[a]![0] <= q[0] + g; a++) { const s = p.lista[a]!, x = metros(q, [s[0], s[1]]); if (x < d) { d = x; mejor = s; } } return mejor;
}
export const precio = (s: Surtidor | null, c: Combustible): number => (s ? s[2 + COMBUSTIBLES.findIndex(([k]) => k === c)] as number : 0);
export const euros = (n: number) => `${n.toFixed(3).replace('.', ',')} €`;
/** El precio de lo que se ha pedido: lo dicho en la frase manda sobre lo elegido en Ajustes. «Gasolina» a secas es la suya, o la 95 si lleva diesel. */
export function precioDicho(p: Precios | null, q: LatLon, c: Combustible | 'gasolina' | null, suyo: Combustible): { euros: number; de: string } | null {
  const k: Combustible = c === null ? suyo : c === 'gasolina' ? (suyo === 'g98' ? 'g98' : 'g95') : c, e = precio(surtidorEn(p, q), k); return e ? { euros: e, de: { g95: 'Gasolina 95', g98: 'Gasolina 98', diesel: 'Diésel', glp: 'GLP' }[k] } : null;
}
const DIAS = 'LMXJVSD';
/** Si esta abierta a esa hora. null: el horario no se entiende. Formas: «L-D: 24H», «L-V: 06:00-22:00; S: 07:00-14:00». */
export function abierta(horario: string, f: Date): boolean | null {
  const hoy = (f.getDay() + 6) % 7, ayer = (hoy + 6) % 7, ya = f.getHours() * 60 + f.getMinutes(); let entiende = false, si = false;
  for (const t of horario.toUpperCase().split(';')) {
    const m = t.trim().match(/^([LMXJVSD])(?:-([LMXJVSD]))?:\s*(.+)$/); if (!m) continue; const a = DIAS.indexOf(m[1]!), b = m[2] ? DIAS.indexOf(m[2]) : a, vale = (d: number) => (a <= b ? d >= a && d <= b : d >= a || d <= b);
    if (/^24\s?H/.test(m[3]!)) { entiende = true; if (vale(hoy)) si = true; continue; }
    for (const h of m[3]!.matchAll(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/g)) { entiende = true; const i = +h[1]! * 60 + +h[2]!, j = +h[3]! * 60 + +h[4]!; if (j > i ? vale(hoy) && ya >= i && ya < j : (vale(hoy) && ya >= i) || (vale(ayer) && ya < j)) si = true; }
  }
  return entiende ? si : null;
}
