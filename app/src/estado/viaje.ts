import { useSyncExternalStore } from 'react';
import * as gps from '../plataforma/gps';
import * as voz from '../plataforma/voz';
import { motor } from '../plataforma/motor';
import { Guia, type Estado as EstadoGuia, type Lectura } from '../nucleo/guia';
import { duracion, ponMedidas, suelta, type Frase, type Pieza } from '../nucleo/frases';
import { recorre, type OpcionesSim } from '../nucleo/simulador';
import { calcula, type Opcion } from '../nucleo/planifica';
import type { LatLon, Ruta } from '../nucleo/tipos';
import { dondeParar, type Descanso } from '../nucleo/parar';
import type { Radar } from '../nucleo/radares';
import RADARES from '../datos/radares.json';
import { PAQUETES } from '../voces';
import { ajusta, estado, recuerda, type Sitio } from './tienda';
import type { Trozo } from '../plataforma/voz.tipos';
// El viaje en marcha. No depende de ninguna pantalla: sigue vivo con el movil apagado.
export interface Viaje { destino: Sitio; paradas: Sitio[]; opcion: Opcion; ruta: Ruta; guia: EstadoGuia; recalculando: boolean; prueba: boolean; terminado: boolean; hechas: number; empezado: number; aviso: string | null }
let V: Viaje | null = null, G: Guia | null = null, tic: ReturnType<typeof setInterval> | null = null, sim: Simulacion | null = null, turno = 0; const oyentes = new Set<() => void>();
const avisa = (p: Partial<Viaje>) => { if (V) { V = { ...V, ...p }; oyentes.forEach((f) => f()); } };
export const viaje = () => V;
export const useViaje = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, viaje, viaje);

/** Junta piezas: las grabadas de la voz elegida y, para lo demas, texto de la voz del movil. */
export function trozosDe(ps: Pieza[]): Trozo[] {
  const p = PAQUETES[estado().ajustes.voz.paquete ?? ''], o: Trozo[] = []; let t = ''; const suelta = () => { if (t) o.push({ texto: t }); t = ''; };
  for (const x of ps) { const a = x.id ? p?.piezas[x.id] : undefined; if (a !== undefined) { suelta(); o.push({ archivo: a }); } else t += (t ? (/[.,]$/.test(t) ? ' ' : ['larga', 'corta', 'abre', 'cierra'].includes(x.id) ? ', ' : ' ') : '') + x.texto; } suelta(); return o;
}
const TONO = { serio: 1, animado: 1.08, gracioso: 1.04 };
export async function di(f: Frase): Promise<void> { const a = estado().ajustes; if (a.mudo) return; await voz.habla(trozosDe(f.piezas), { voz: a.voz.movil, ritmo: a.ritmo, tono: TONO[a.caracter], volumen: a.volumen, bajarMusica: a.bajarMusica }); }
async function habla(f: Frase) { const yo = ++turno, t0 = Date.now(); try { await di(f); } catch { /* sin voz no se para el viaje */ } if (!sim && yo === turno && G && Date.now() - t0 > 300) G.callado(Date.now() / 1000 + 0.15); }

function recibe(e: EstadoGuia) {
  if (!V || V.terminado) return; const h = G?.paradasHechas ?? 0; if (h !== V.hechas) avisa({ hechas: h }); if (e.hablar) void habla(e.hablar); avisa({ guia: e }); if (e.recalcular) void recalcula(e.recalcular.desde, e.recalcular.rumbo);
}
export function lectura(l: Lectura) { if (G) recibe(G.gps(l)); }

async function recalcula(desde: LatLon, rumbo: number | null, op: { salta?: boolean; antes?: Sitio } = {}) {
  if (!V || V.recalculando) return; const este = V.empezado; avisa({ recalculando: true });
  try {
    const quedan = [...(op.antes ? [op.antes] : []), ...V.paradas.slice((G?.paradasHechas ?? 0) + (op.salta ? 1 : 0))], a = estado().ajustes, sitios = [desde, ...quedan.map((p) => p.punto), V.destino.punto], estilo = V.opcion.estilo === 'corta' ? 'corta' : 'rapida', r = (await calcula(motor, sitios, estilo, a.evitar, { rumbo }).catch((e) => { if (rumbo === null) throw e; return calcula(motor, sitios, estilo, a.evitar); }))[0]!;
    if (!V || !G || V.empezado !== este) return; G = new Guia(r, copiloto(), { ritmo: a.ritmo, memoria: G, radares: RADARES as unknown as Radar[], t: sim ? sim.t : Date.now() / 1000 }); avisa({ ruta: r, paradas: quedan, hechas: 0, recalculando: false, aviso: null }); if (sim) sim.sigue(r);
  } catch { if (V?.empezado !== este) return; avisa({ recalculando: false, aviso: 'No encuentro camino por aquí' }); void habla(suelta('sin_ruta')); }
}
/** Quita la siguiente parada y sigue hacia lo que quede. */
export function saltaParada() { if (V && G && V.paradas.length > V.hechas) void recalcula(V.guia.posicion, V.guia.velocidad > 3 ? V.guia.rumbo : null, { salta: true }); }
/** Para antes en un sitio y despues sigue con lo que hubiera. */
export function paraEn(s: Sitio) { if (V && G) void recalcula(V.guia.posicion, V.guia.velocidad > 3 ? V.guia.rumbo : null, { antes: s }); }
/** Sitios por delante donde parar sin salirse apenas. */
export async function buscaDescanso(): Promise<Descanso[]> { if (!V || !G) return []; return dondeParar(estado().zonas.map((z) => z.base), motor, V.ruta, G.metros, [...V.paradas.slice(V.hechas).map((p) => p.punto), V.destino.punto], estado().ajustes.evitar); }
const copiloto = () => { ponMedidas(PAQUETES[estado().ajustes.voz.paquete ?? '']?.segundos); const { nivel, rally, caracter, avisoLimite, bromas, radares, descanso } = estado().ajustes; return { nivel, rally, caracter, avisoLimite, bromas, radares, descanso }; };

/** prueba: recorre la ruta con el simulador, sin moverse del sitio. */
export async function empieza(o: { destino: Sitio; paradas: Sitio[]; opcion: Opcion; prueba?: boolean; sim?: OpcionesSim }) {
  await termina(); const r = o.opcion.ruta; G = new Guia(r, copiloto(), { saludo: true, radares: RADARES as unknown as Radar[], ritmo: estado().ajustes.ritmo, t: o.prueba ? 0 : Date.now() / 1000 });
  V = { destino: o.destino, paradas: o.paradas, opcion: o.opcion, ruta: r, guia: G.reloj(0), recalculando: false, prueba: !!o.prueba, terminado: false, hechas: 0, empezado: Date.now(), aviso: null }; recuerda(o.destino); avisa({});
  if (o.prueba) { sim = new Simulacion(r, o.sim ?? {}); sim.arranca(); } else { await gps.empieza(lectura); tic = setInterval(() => { if (G) recibe(G.reloj(Date.now() / 1000)); }, 1000); }
}
export async function termina() { if (tic) clearInterval(tic); tic = null; sim?.para(); sim = null; G = null; turno++; await voz.calla().catch(() => {}); await gps.termina().catch(() => {}); if (V) { V = { ...V, terminado: true }; oyentes.forEach((f) => f()); V = null; oyentes.forEach((f) => f()); } }
export const silencio = () => { const m = !estado().ajustes.mudo; ajusta({ mudo: m }); if (m) void voz.calla(); };

/** Mueve el coche por la ruta. rapidez: cuantos segundos de viaje pasan en cada segundo de verdad. */
class Simulacion {
  t = 0; rapidez = 1; private op: OpcionesSim; private r: Ruta; private g: ReturnType<typeof recorre>; private id: ReturnType<typeof setTimeout> | null = null; private mudo = false; private desvio = false;
  constructor(r: Ruta, op: OpcionesSim = {}) { this.r = r; this.op = op; this.g = recorre(r, op); }
  sigue(r: Ruta) { this.r = r; this.desvio = false; this.base = this.t; this.g = recorre(r, { ...this.op, seSaleEn: undefined, desde: 0 }); }
  private base = 0;
  arranca() { const da = () => { this.paso(); this.id = setTimeout(da, 1000 / this.rapidez); }; this.id = setTimeout(da, 60); }
  para() { if (this.id) clearTimeout(this.id); this.id = null; }
  paso() { const s = this.g.next(); if (s.done || !G) return this.para(); this.t = this.base + s.value.t; const l = s.value.lectura; recibe(l && !this.mudo ? G.gps({ ...l, t: this.t }) : G.reloj(this.t)); }
  pierdeSenal(si: boolean) { this.mudo = si; }
  equivocate() { if (!G || this.desvio) return; this.desvio = true; const d = G.metros; this.base = this.t; this.g = recorre(this.r, { ...this.op, desde: d, seSaleEn: d + 5 }); }
}
export const simulacion = () => sim;
if (typeof document !== 'undefined') (globalThis as { rasante?: object }).rasante = { simulacion, viaje };   // solo en el ordenador: lo usa pruebas/pantallas.mjs
export const segundosDe = (f: Frase) => duracion(f.piezas, estado().ajustes.ritmo);
