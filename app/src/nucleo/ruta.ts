import { acumula, descifra, giro } from './geo.ts';
import { curvasDe } from './curvas.ts';
import type { ClaseManiobra, Dureza, Lado, LatLon, Maniobra, Ruta, Tramo, Via } from './tipos.ts';
// Convierte la respuesta de Valhalla (route + trace_attributes) en una Ruta nuestra.

export interface ManiobraV { type: number; begin_shape_index: number; end_shape_index: number; bearing_before?: number; bearing_after?: number; street_names?: string[]; begin_street_names?: string[]; roundabout_exit_count?: number; sign?: { exit_number_elements?: { text: string }[]; exit_branch_elements?: { text: string }[]; exit_toward_elements?: { text: string }[] } }
export interface ViajeV { legs: { shape: string; maneuvers: ManiobraV[] }[]; summary: { time: number; length: number; has_toll?: boolean; has_ferry?: boolean } }
export interface BordeV { begin_shape_index: number; end_shape_index: number; speed_limit?: number | string; road_class?: string; use?: string; tunnel?: boolean; roundabout?: boolean; unpaved?: boolean; toll?: boolean; density?: number; names?: string[] }

const TIPO_VIA = /^(calle|c\/|avenida|avda|plaza|paseo|camino|carretera|ronda|travesia|travesía|puente|cuesta|portal|parque|autov|autop|rotonda|glorieta|callej|canton|cantón|barrio|pasaje|senda|gran v)/i;
/** De «Posta kalea / Calle Postas» se queda con el nombre que se va a leer. */
export function nombreLeible(n: string): string {
  const v = n.split(/\s+\/\s+/); return (v.find((x) => TIPO_VIA.test(x)) ?? v[0] ?? '').trim();
}
const esRef = (n: string) => /^[A-Z]{1,4}[-\s]?\d+[A-Za-z]?$/.test(n.trim());
function reparte(ns: string[] | undefined): { nombre: string; ref: string } {
  const ref = ns?.find(esRef) ?? '', nombres = (ns ?? []).filter((n) => !esRef(n)).map(nombreLeible);
  return { ref, nombre: nombres.find((n) => TIPO_VIA.test(n)) ?? nombres[0] ?? '' };
}
/** Lo cerrado que es un giro en un cruce, con la misma escala que las curvas. */
export function durezaDeGiro(g: number): Dureza { const a = Math.abs(g); return a > 135 ? 1 : a > 105 ? 2 : a > 60 ? 3 : a > 35 ? 4 : 5; }

const CLASES: Record<number, [ClaseManiobra, Lado | '']> = {
  1: ['salida', ''], 2: ['salida', 'derecha'], 3: ['salida', 'izquierda'], 4: ['meta', ''], 5: ['meta', 'derecha'], 6: ['meta', 'izquierda'], 7: ['recto', ''], 8: ['recto', ''],
  9: ['giro', 'derecha'], 10: ['giro', 'derecha'], 11: ['giro', 'derecha'], 12: ['giro', 'derecha'], 13: ['giro', 'izquierda'], 14: ['giro', 'izquierda'], 15: ['giro', 'izquierda'], 16: ['giro', 'izquierda'],
  17: ['desvio', ''], 18: ['desvio', 'derecha'], 19: ['desvio', 'izquierda'], 20: ['desvio', 'derecha'], 21: ['desvio', 'izquierda'], 22: ['desvio', ''], 23: ['desvio', 'derecha'], 24: ['desvio', 'izquierda'],
  25: ['incorporacion', ''], 26: ['rotonda', ''], 27: ['recto', ''], 28: ['ferri', ''], 29: ['recto', ''], 37: ['incorporacion', 'derecha'], 38: ['incorporacion', 'izquierda'],
};
function clasifica(e: BordeV): Via {
  const c = e.road_class ?? '', l = typeof e.speed_limit === 'number' ? e.speed_limit : 0, dens = e.density ?? 0;
  if (c === 'motorway' || (c === 'trunk' && l >= 100)) return 'autopista';
  if (dens >= 6 || (l > 0 && l <= 50 && dens >= 3) || c === 'residential' || (l > 0 && l <= 30)) return 'ciudad';
  return 'carretera';
}
export function construyeRuta(v: ViajeV, atributos: { edges: BordeV[] }[]): Ruta {
  const puntos: LatLon[] = [], bases: number[] = [];
  for (const l of v.legs) { const p = descifra(l.shape); bases.push(puntos.length ? puntos.length - 1 : 0); puntos.push(...(puntos.length ? p.slice(1) : p)); }
  const acum = acumula(puntos), total = acum[acum.length - 1] ?? 0, en = (pierna: number, i: number) => acum[Math.min(acum.length - 1, bases[pierna]! + i)]!;
  // tramos
  const tramos: Tramo[] = [];
  atributos.forEach((a, p) => a.edges.forEach((e) => {
    const t: Tramo = { ini: en(p, e.begin_shape_index), fin: en(p, e.end_shape_index), via: clasifica(e), limite: typeof e.speed_limit === 'number' && e.speed_limit > 0 && e.speed_limit < 140 ? e.speed_limit : null,
      tunel: !!e.tunnel, rotonda: !!e.roundabout, tierra: !!e.unpaved, peaje: !!e.toll, enlace: e.use === 'ramp' || e.use === 'turn_channel', nombre: reparte(e.names).nombre || reparte(e.names).ref };
    if (t.fin <= t.ini) return; const u = tramos[tramos.length - 1];
    if (u && u.via === t.via && u.limite === t.limite && u.tunel === t.tunel && u.rotonda === t.rotonda && u.tierra === t.tierra && u.peaje === t.peaje && u.enlace === t.enlace && u.nombre === t.nombre) u.fin = t.fin; else tramos.push(t);
  }));
  if (!tramos.length) tramos.push({ ini: 0, fin: total, via: 'carretera', limite: null, tunel: false, rotonda: false, tierra: false, peaje: false, enlace: false, nombre: '' });
  alisa(tramos);
  // maniobras
  const maniobras: Maniobra[] = [];
  v.legs.forEach((l, p) => l.maneuvers.forEach((m, i) => {
    let [clase, lado] = CLASES[m.type] ?? ['recto', '']; const sig = l.maneuvers[i + 1];
    if (clase === 'salida' && p > 0) return;
    if (clase === 'meta' && p < v.legs.length - 1) clase = 'parada';
    const nombres = clase === 'rotonda' && sig?.type === 27 ? sig : m, { nombre, ref } = reparte(nombres.begin_street_names ?? nombres.street_names);
    const g = m.bearing_before !== undefined && m.bearing_after !== undefined ? giro(m.bearing_before, m.bearing_after) : 0;
    if (clase === 'giro' && !lado) lado = g >= 0 ? 'derecha' : 'izquierda';
    const s = m.sign, junta = (x?: { text: string }[]) => (x ?? []).map((e) => nombreLeible(e.text)).filter((x) => x && !esRef(x)).slice(0, 2).join(', ');
    maniobras.push({ clase, lado, d: en(p, m.begin_shape_index), fin: clase === 'rotonda' && sig ? en(p, sig.begin_shape_index) : en(p, m.begin_shape_index), n: durezaDeGiro(g), hacia: nombre, ref,
      numSalida: m.roundabout_exit_count ?? 0, cartel: junta(s?.exit_toward_elements) || junta(s?.exit_branch_elements), cambioDeSentido: m.type === 12 || m.type === 13, sale: m.type >= 17 && m.type <= 21 });
  }));
  // curvas: fuera las que en realidad son un cruce o una rotonda
  const giros = maniobras.filter((m) => m.clase === 'giro' || m.clase === 'rotonda' || (m.clase === 'desvio' && m.lado));
  const curvas = curvasDe(puntos).filter((c) => {
    const r = tramos.some((t) => t.rotonda && t.ini < c.fin && t.fin > c.ini); if (r) return false;
    return !giros.some((m) => m.d > c.ini - 18 && m.d < c.fin + 18 && (c.fin - c.ini < 140 || Math.abs(m.d - c.ini) < 18));
  });
  return { puntos, acum, total, segundos: v.summary.time, maniobras, tramos, curvas, peaje: !!v.summary.has_toll, ferri: !!v.summary.has_ferry, tierra: tramos.some((t) => t.tierra && t.fin - t.ini > 80) };
}
/** Un trocito de «ciudad» de 80 m en mitad de una carretera no es una ciudad. */
function alisa(t: Tramo[]) {
  for (let i = 1; i < t.length - 1; i++) {
    let j = i; while (j < t.length - 1 && t[j]!.via === t[i]!.via) j++;
    if (t[i]!.via !== t[i - 1]!.via && t[j]!.via === t[i - 1]!.via && t[j - 1]!.fin - t[i]!.ini < 180) for (let k = i; k < j; k++) t[k]!.via = t[i - 1]!.via;
  }
}
export function tramoEn(r: Ruta, d: number): Tramo {
  let a = 0, b = r.tramos.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (r.tramos[m]!.ini <= d) a = m; else b = m - 1; } return r.tramos[a]!;
}
