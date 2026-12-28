import { useSyncExternalStore } from 'react';
import { guarda, lee } from '../plataforma/almacen';
import { ponMios, type CocheMio } from '../coches';
import type { Caracter, LatLon, Nivel } from '../nucleo/tipos';
import { EVITAR, type Evitar } from '../nucleo/peticion';
import type { Zona } from '../plataforma/zonas.tipos';
// Todo lo que se recuerda entre un dia y otro. Vive solo en el movil.
/** propio: el nombre se lo ha puesto la persona («Casa de mi tío»); la direccion va en el detalle. */
export interface Sitio { nombre: string; detalle: string; punto: LatLon; tipo: string; propio?: boolean }
export interface Ajustes {
  visto: boolean; nivel: Nivel; rally: boolean; caracter: Caracter; avisoLimite: boolean; bromas: boolean; semaforo: boolean; noche: 'auto' | 'dia' | 'noche';
  voz: { paquete: string | null; movil: string | null }; ritmo: number; volumen: number; bajarMusica: boolean; mudo: boolean; coche: { modelo: string; color: string }; evitar: Evitar; norteArriba: boolean; colores: boolean; viento: boolean;
}
export const DE_FABRICA: Ajustes = { visto: false, nivel: 'normal', rally: true, caracter: 'serio', avisoLimite: true, bromas: true, semaforo: true, noche: 'auto', voz: { paquete: null, movil: null }, ritmo: 1.05, volumen: 1, bajarMusica: true, mudo: false, coche: { modelo: 'compacto', color: 'rojo' }, evitar: EVITAR, norteArriba: false, colores: true, viento: true };
export interface Estado { listo: boolean; ajustes: Ajustes; casa: Sitio | null; trabajo: Sitio | null; favoritos: Sitio[]; recientes: Sitio[]; coches: CocheMio[]; zonas: Zona[]; aqui: { punto: LatLon; velocidad: number } | null }
let E: Estado = { listo: false, ajustes: DE_FABRICA, casa: null, trabajo: null, favoritos: [], recientes: [], coches: [], zonas: [], aqui: null };
const oyentes = new Set<() => void>(); let reloj: ReturnType<typeof setTimeout> | null = null;
export const estado = () => E;
export function pon(p: Partial<Estado>, guardar = true) {
  E = { ...E, ...p }; oyentes.forEach((f) => f()); if (!guardar) return; if (reloj) clearTimeout(reloj);
  reloj = setTimeout(() => { const { ajustes, casa, trabajo, favoritos, recientes, coches } = E; void guarda('estado', { version: 1, ajustes, casa, trabajo, favoritos, recientes, coches }); }, 250);
}
export const ajusta = (p: Partial<Ajustes>) => pon({ ajustes: { ...E.ajustes, ...p } });
export async function carga() { const g = await lee<Partial<Estado>>('estado'); E = { ...E, ...(g ?? {}), ajustes: { ...DE_FABRICA, ...(g?.ajustes ?? {}), evitar: { ...EVITAR, ...(g?.ajustes?.evitar ?? {}) } }, zonas: E.zonas, aqui: E.aqui, listo: true }; ponMios(E.coches); oyentes.forEach((f) => f()); }
const suscribe = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export function useEstado<T>(que: (e: Estado) => T): T { return useSyncExternalStore(suscribe, () => que(E), () => que(E)); }
const mismo = (a: Sitio, b: Sitio) => Math.abs(a.punto[0] - b.punto[0]) < 1e-4 && Math.abs(a.punto[1] - b.punto[1]) < 1e-4;
export const esFavorito = (s: Sitio) => E.favoritos.some((f) => mismo(f, s));
export const cambiaFavorito = (s: Sitio) => pon({ favoritos: esFavorito(s) ? E.favoritos.filter((f) => !mismo(f, s)) : [s, ...E.favoritos] });
export const recuerda = (s: Sitio) => pon({ recientes: [s, ...E.recientes.filter((r) => !mismo(r, s))].slice(0, 20) });
