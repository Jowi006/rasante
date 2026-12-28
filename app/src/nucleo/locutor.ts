import { duracion, luego, piezasDeCurva, piezasDeManiobra, type Frase, type Pieza } from './frases.ts';
import { tramoEn } from './ruta.ts';
import type { AjustesCopiloto, Nota, Ruta, Via } from './tipos.ts';
// Decide CUANDO se dice cada nota. No habla: devuelve la frase que toca ahora, o nada.

export const TIEMPOS = {
  margenCurva: 3.5,            // segundos libres entre que acaba de hablar y empieza la curva
  minimoCurva: 1.3,            // si queda menos que esto, la curva ya no se canta
  lejos: { ciudad: [220, 20], carretera: [500, 24], autopista: [2000, 60] } as Record<Via, [number, number]>,   // metros o segundos, lo que sea mayor
  cerca: { ciudad: [70, 10], carretera: [130, 11], autopista: [500, 17] } as Record<Via, [number, number]>,
  ya: { ciudad: [22, 3], carretera: [35, 3], autopista: [60, 3.5] } as Record<Via, [number, number]>,
  seguida: 25, maximoUnidas: 3, maximoSegundos: 6.5,
};
export class Locutor {
  private r: Ruta; private notas: Nota[]; private a: AjustesCopiloto; private velocidad: number;
  private dicho = new Map<Nota, Set<string>>();
  /** instante (s) hasta el que se esta hablando */
  libreEn = 0;
  constructor(r: Ruta, notas: Nota[], a: AjustesCopiloto, velocidad = 1) { this.r = r; this.notas = notas; this.a = a; this.velocidad = velocidad; }
  private marca(n: Nota, c: string) { let s = this.dicho.get(n); if (!s) this.dicho.set(n, (s = new Set())); s.add(c); }
  private tiene(n: Nota, c: string) { return this.dicho.get(n)?.has(c) ?? false; }

  /** d: metros recorridos; v: m/s; t: segundos. */
  toca(d: number, v: number, t: number): Frase | null {
    if (t < this.libreEn || v < 0.8) return null;
    const f = this.maniobra(d, v) ?? this.curva(d, v);
    if (f) this.libreEn = t + duracion(f.piezas, this.velocidad);
    return f;
  }
  /** Si se puede hablar `seg` segundos sin retrasar nada: ni una curva ni ningun aviso de desvio tocan mientras tanto. */
  libre(d: number, v: number, seg: number): boolean {
    v = v * 1.25 + 2; seg += 2;   // por si acelera o la voz tarda mas de lo calculado
    const via = tramoEn(this.r, d).via;
    for (const n of this.notas) {
      if (n.d <= d) continue; const falta = n.d - d;
      if (n.clase === 'curva') { if (!this.tiene(n, 'x') && falta < v * (seg + TIEMPOS.margenCurva + 6) + 12) return false; continue; }
      for (const k of ['lejos', 'cerca', 'ya'] as const) for (const x of new Set([via, tramoEn(this.r, Math.min(n.d, d + v * seg)).via])) { const u = Math.max(TIEMPOS[k][x][0], v * TIEMPOS[k][x][1]); if (!this.tiene(n, k) && falta - v * (seg + 1) < u) return false; }
    }
    return true;
  }
  private maniobra(d: number, v: number): Frase | null {
    const i = this.notas.findIndex((n) => n.clase === 'maniobra' && n.d > d + 1); if (i < 0) return null;
    const n = this.notas[i]!; if (n.clase !== 'maniobra') return null;
    const falta = n.d - d, via = tramoEn(this.r, d).via, u = (k: 'lejos' | 'cerca' | 'ya') => Math.max(TIEMPOS[k][via][0], v * TIEMPOS[k][via][1]);
    const da = (cuando: 'lejos' | 'cerca' | 'ya', ps: Pieza[]): Frase | null => { this.marca(n, cuando); if (cuando !== 'lejos') this.marca(n, 'lejos'); if (cuando === 'ya') this.marca(n, 'cerca'); return ps.length ? { piezas: ps, clave: `${n.m.clase}-${cuando}-${Math.round(n.d)}`, prioridad: 5 } : null; };
    if (falta <= u('ya')) return this.tiene(n, 'ya') ? null : da('ya', this.tiene(n, 'cerca') && n.m.clase === 'rotonda' ? [] : piezasDeManiobra(n.m, 0, this.a.rally, 'ya'));
    if (falta <= u('cerca')) {
      if (this.tiene(n, 'cerca')) return null;
      const s = this.notas.slice(i + 1).find((x) => x.clase === 'maniobra'), ps = piezasDeManiobra(n.m, falta, this.a.rally, 'cerca');
      if (s?.clase === 'maniobra' && s.d - n.fin < Math.max(60, v * 6) && ps.length) ps.push(...luego(s.m));
      return da('cerca', ps);
    }
    if (falta <= u('lejos') && !this.tiene(n, 'lejos')) {
      if (falta < u('cerca') * 1.7 || (this.a.nivel === 'pocas' && via === 'ciudad')) { this.marca(n, 'lejos'); return null; }
      return da('lejos', piezasDeManiobra(n.m, falta, this.a.rally, 'lejos'));
    }
    return null;
  }
  private curva(d: number, v: number): Frase | null {
    const i = this.notas.findIndex((n) => n.clase === 'curva' && n.d > d && !this.tiene(n, 'x')); if (i < 0) return null;
    const n = this.notas[i]!; if (n.clase !== 'curva') return null;
    let ps = piezasDeCurva(n.curva, n.d - d), dur = duracion(ps, this.velocidad);
    const falta = n.d - d;
    if (falta > v * (dur + TIEMPOS.margenCurva) + 12) return null;
    if (falta < v * (dur + TIEMPOS.minimoCurva)) {          // no da tiempo: se prueba sin distancia y, si tampoco, se calla
      ps = piezasDeCurva(n.curva, 0); dur = duracion(ps, this.velocidad);
      if (falta < v * (dur * 0.8 + 0.4)) { this.marca(n, 'x'); return null; }
    }
    // un desvio que haya que avisar mientras tanto manda sobre la curva
    const m = this.notas.find((x) => x.clase === 'maniobra' && x.d > d + 1);
    if (m) { const via = tramoEn(this.r, d).via, faltaM = m.d - d; for (const k of ['cerca', 'ya'] as const) { const u = Math.max(TIEMPOS[k][via][0], v * TIEMPOS[k][via][1]); if (!this.tiene(m, k) && faltaM > u && faltaM - v * dur < u - v * 0.5) return null; } }
    const usadas: Nota[] = [n]; let fin = n.fin;
    for (let j = i + 1; j < this.notas.length && usadas.length < TIEMPOS.maximoUnidas; j++) {
      const s = this.notas[j]!; if (s.clase !== 'curva') break;
      const hueco = s.d - fin, unida = hueco < TIEMPOS.seguida, extra = piezasDeCurva(s.curva, hueco, unida), dx = duracion(extra, this.velocidad);
      if (!unida && hueco > v * (dx + TIEMPOS.minimoCurva + 1)) break;
      if (dur + dx > TIEMPOS.maximoSegundos) break;
      ps = [...ps, ...extra]; dur += dx; usadas.push(s); fin = s.fin;
    }
    usadas.forEach((x) => this.marca(x, 'x'));
    return { piezas: ps, clave: `curva-${Math.round(n.d)}`, prioridad: 4 };
  }
}
