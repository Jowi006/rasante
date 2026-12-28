import { useSyncExternalStore } from 'react';
import { abierta, compacta, precio, surtidorEn, type Precios } from '../nucleo/precios';
import type { LatLon } from '../nucleo/tipos';
import { PRECIOS } from '../config';
import { guarda, lee } from '../plataforma/almacen';
import { estado } from './tienda';
// La lista de precios se baja entera (12 MB), como mucho una vez al dia y solo al mirar gasolineras. Sin cobertura vale la ultima.
let P: Precios | null = null, leida: Promise<void> | null = null, baja: Promise<void> | null = null, falloEn = 0; const oyentes = new Set<() => void>(), avisa = () => oyentes.forEach((f) => f());
const DIA = 24 * 3600e3, OTRA_VEZ = 10 * 60e3;
export const precios = () => (estado().ajustes.precios ? P : null);
export const usePrecios = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, precios, precios);
/** Lo guardado, sin usar internet. */
export const preciosGuardados = () => (leida ??= lee<Precios>('precios').then((x) => { if (x?.lista?.length && !P) { P = x; avisa(); } }).catch(() => {}));
export async function pidePrecios(): Promise<void> {
  if (!estado().ajustes.precios) return; await preciosGuardados(); if ((P && Date.now() - P.cuando < DIA) || Date.now() - falloEn < OTRA_VEZ) return;
  baja ??= (async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); try { const r = await fetch(PRECIOS, { headers: { Accept: 'application/json' }, signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); P = compacta(await r.json(), Date.now()); avisa(); void guarda('precios', P).catch(() => {}); } catch (e) { falloEn = Date.now(); console.log('precios', String(e)); } finally { clearTimeout(t); baja = null; } })(); return baja;
}
/** Precio y si esta abierta, para una gasolinera del mapa. */
export function surtidor(p: Precios | null, q: LatLon): { euros: number; abierta: boolean | null } | null { const s = surtidorEn(p, q); return s ? { euros: precio(s, estado().ajustes.combustible), abierta: abierta(s[6], new Date()) } : null; }
/** Si se sabe seguro que ahora esta cerrada. */
export const cerrada = (l: { tipo: string; punto: LatLon }) => l.tipo === 'gasolinera' && surtidor(precios(), l.punto)?.abierta === false;
