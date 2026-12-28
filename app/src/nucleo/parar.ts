import { enCaja, type Base, type Lugar } from './busqueda.ts';
import { metros, proyecta, puntoEn } from './geo.ts';
import type { Evitar } from './peticion.ts';
import { calcula, type Motor } from './planifica.ts';
import type { LatLon, Ruta } from './tipos.ts';
// Donde parar sin salirse apenas de la ruta: areas de servicio, gasolineras y cafeterias que vienen por delante.
export interface Descanso { lugar: Lugar; falta: number; retraso: number }   // metros hasta alli y segundos de mas en el viaje
export const PARAR = { antes: 2500, hasta: 45000, lado: 450, prueba: 6, retraso: 600, ensena: 3 };
const VALE = (l: Lugar) => l.tipo === 'gasolinera' || /caf[eé]|cafeter|\bbar\b|[aá]rea|venta|restaurante|asador|hostal/i.test(l.nombre);
export async function dondeParar(bases: Base[], m: Motor, r: Ruta, d: number, meta: LatLon[], evitar: Evitar, tipos = ['gasolinera', 'comida']): Promise<Descanso[]> {
  const v = new Map<string, { l: Lugar; d: number; lejos: number }>(), fin = Math.min(r.total - 1500, d + PARAR.hasta), g = PARAR.lado / 111000;
  for (let a = d + PARAR.antes; a < fin; a += 4000) {
    const b = Math.min(fin, a + 4000), c: [number, number, number, number] = [180, 90, -180, -90]; for (let x = a; x <= b; x += 250) { const [la, lo] = puntoEn(r.puntos, r.acum, x); c[0] = Math.min(c[0], lo); c[1] = Math.min(c[1], la); c[2] = Math.max(c[2], lo); c[3] = Math.max(c[3], la); }
    const h = g / Math.cos((c[1] * Math.PI) / 180);
    for (const l of await enCaja(bases, [c[0] - h, c[1] - g, c[2] + h, c[3] + g], tipos, { maximo: 60 })) { if (v.has(l.clave) || !VALE(l)) continue; const q = proyecta(r.puntos, r.acum, l.punto, a, b); if (q.lejos <= PARAR.lado) v.set(l.clave, { l, d: q.d, lejos: q.lejos }); }
  }
  // repartidos por el camino y con preferencia por las gasolineras: suelen tener aseos, cafe y sitio para aparcar
  const c: { l: Lugar; d: number }[] = []; for (const x of [...v.values()].sort((p, q) => p.lejos + (p.l.tipo === 'gasolinera' ? 0 : 200) - q.lejos - (q.l.tipo === 'gasolinera' ? 0 : 200))) { if (c.length >= PARAR.prueba) break; if (c.every((y) => metros(y.l.punto, x.l.punto) > 1500)) c.push(x); }
  const de = puntoEn(r.puntos, r.acum, d), base = (await calcula(m, [de, ...meta], 'rapida', evitar))[0]!.segundos, o: Descanso[] = [];
  for (const x of c) { try { const s = (await calcula(m, [de, x.l.punto, ...meta], 'rapida', evitar))[0]!, retraso = Math.max(0, s.segundos - base); if (retraso <= PARAR.retraso) o.push({ lugar: x.l, falta: x.d - d, retraso }); } catch { /* a ese no se llega */ } }
  return o.sort((p, q) => p.retraso + p.falta / 60 - q.retraso - q.falta / 60).slice(0, PARAR.ensena).sort((p, q) => p.falta - q.falta);
}
/** Camino a pie hasta el coche. Si no se puede calcular, la linea recta. */
export async function andando(m: Motor, a: LatLon, b: LatLon, descifra: (s: string) => LatLon[]): Promise<{ puntos: LatLon[]; metros: number; recto: boolean }> {
  try {
    const r = JSON.parse(await m.ruta(JSON.stringify({ locations: [a, b].map(([lat, lon]) => ({ lat, lon })), costing: 'pedestrian', language: 'es-ES', units: 'kilometers' }))) as { trip?: { summary: { length: number }; legs: { shape: string }[] } };
    if (r.trip) return { puntos: [a, ...r.trip.legs.flatMap((l) => descifra(l.shape)), b], metros: r.trip.summary.length * 1000, recto: false };
  } catch { /* sin camino a pie */ } return { puntos: [a, b], metros: metros(a, b), recto: true };
}
