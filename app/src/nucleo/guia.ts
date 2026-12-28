import { giro, metros, proyecta, puntoEn, rumboEn } from './geo.ts';
import { notasDe } from './notas.ts';
import { Locutor } from './locutor.ts';
import { broma, duracion, suceso, suelta, type Frase } from './frases.ts';
import { tramoEn } from './ruta.ts';
import { enRuta, type Radar, type RadarEnRuta } from './radares.ts';
import type { AjustesCopiloto, LatLon, Nota, Ruta, Via } from './tipos.ts';
// Sigue la ruta: donde estamos, que toca decir, que se ensena y si nos hemos salido.

export interface Lectura { lat: number; lon: number; precision: number; velocidad: number | null; rumbo: number | null; t: number }   // t en segundos
export interface Estado {
  posicion: LatLon; rumbo: number; d: number; falta: number; segundos: number; velocidad: number;      // velocidad en m/s
  limite: number | null; via: Via; actual: Nota | null; siguientes: Nota[]; pasado: boolean;
  situacion: 'ruta' | 'fuera' | 'sinSenal' | 'llegada'; hablar: Frase | null; recalcular: { desde: LatLon; rumbo: number | null } | null;
  radar: { falta: number; limite: number | null } | null; descanso: number;      // descanso: cuantas veces ha tocado proponer parar
}
export const GUIA = { lejos: 26, pegado: 11, torcido: 50, lecturasFuera: 2, sinSenal: 3.5, olvido: 150, entreRecalculos: 5, entreAvisosFuera: 45, meta: 28, sobreLimite: 5, sobreLimiteTanto: 0.07, segundosSobreLimite: 3, entreAvisosLimite: 90, junto: 80, pararse: 35, antes: 150, entreBromas: 300, primeraBroma: 90, recta: 400, rectaSegundos: 18, radarAntes: 20, radarMinimo: 300, radarTarde: 5, radarSeVe: 1000, cadaDescanso: 7200, esDescanso: 600 };   // junto: metros alrededor de una parada (o del destino) donde salirse de la linea es normal: se entra a repostar o a aparcar

export class Guia {
  readonly ruta: Ruta; readonly notas: Nota[]; private a: AjustesCopiloto; private loc: Locutor; private ritmo: number;
  private d = 0; private v = 0; private t = 0; private ultima = -1e9; private fuera = 0; private lejos = 0; private baile = 4; private sospecha = 0; private pos: LatLon; private rum = 0;
  private ultRecalculo = -1e9; private ultAvisoFuera = -1e9; private cola: Frase[] = []; private sinSenal = false; private llegado = false;
  private paradas: { d: number; punto: LatLon }[]; private hechas = 0;
  private limEntrada: number | null = null; private desdeLimite = -1; private ultLimite = -1e9; private veces = { fuera: 0, limite: 0, broma: 0 }; private ultBroma: number;
  private radares: RadarEnRuta[] = []; private dichos = new Map<string, number>(); private alVolante = 0; private quieto = 0; private descansos = 0; private antesT = -1;
  constructor(ruta: Ruta, a: AjustesCopiloto, op: { ritmo?: number; saludo?: boolean; t?: number; memoria?: Guia; radares?: readonly Radar[] } = {}) {
    this.ruta = ruta; this.a = a; this.ritmo = op.ritmo ?? 1; this.notas = notasDe(ruta, a); this.loc = new Locutor(ruta, this.notas, a, this.ritmo); this.pos = ruta.puntos[0]!; this.rum = rumboEn(ruta.puntos, ruta.acum, 5); this.t = op.t ?? 0; this.ultBroma = this.t - GUIA.entreBromas + GUIA.primeraBroma; this.veces.broma = Math.floor(ruta.total); this.veces.limite = Math.floor(ruta.total);
    this.paradas = ruta.maniobras.filter((m) => m.clase === 'parada').map((m) => ({ d: m.d, punto: puntoEn(ruta.puntos, ruta.acum, m.d) }));
    if (a.radares && op.radares) this.radares = enRuta(ruta, op.radares);
    if (op.saludo) this.cola.push(suceso('vamos', a.caracter, Math.floor(ruta.total)));
    if (op.memoria) { const m = op.memoria; this.ultRecalculo = m.ultRecalculo; this.ultAvisoFuera = m.ultAvisoFuera; this.ultLimite = m.ultLimite; this.veces = m.veces; this.ultBroma = m.ultBroma; this.dichos = m.dichos; this.alVolante = m.alVolante; this.quieto = m.quieto; this.descansos = m.descansos; this.antesT = m.antesT; this.loc.libreEn = m.loc.libreEn; this.v = m.v; this.ultima = m.ultima; }
  }
  /** Avisa de que se ha terminado de hablar antes o despues de lo calculado. */
  callado(t: number) { this.loc.libreEn = t; }
  get metros() { return this.d; }
  /** Cuantas paradas de esta ruta ya se han hecho. */
  get paradasHechas() { return this.hechas; }
  private paradaHecha() { const x = this.paradas[this.hechas++]!; this.d = Math.max(this.d, x.d); this.fuera = 0; this.sospecha = 0; this.cola.push(suelta('en_parada')); }

  gps(l: Lectura): Estado {
    const p: LatLon = [l.lat, l.lon], dt = Math.max(0.05, l.t - this.t), primera = this.ultima < -1e8;
    if (l.precision > GUIA.olvido) return this.reloj(l.t);
    const salto = metros(this.pos, p); let v = l.velocidad ?? (primera ? 0 : salto / dt); if (!Number.isFinite(v) || v < 0) v = 0; if (v > 70) v = this.v;
    this.v = primera ? v : this.v + (v - this.v) * Math.min(1, dt / 0.8);
    if (this.sinSenal) { this.sinSenal = false; if (l.t - this.ultima > 25) this.cola.push(suelta('con_senal')); }
    // se busca cerca de donde ibamos; si no aparece, en toda la ruta
    const margen = Math.max(GUIA.lejos, Math.min(60, l.precision * 1.5)), hueco = l.t - this.ultima, atras = primera ? 0 : 40, delante = primera ? this.ruta.total : 120 + Math.max(this.v, 8) * hueco * 1.8;
    // hasta no hacer la parada no se mira mas alla: muchas veces se vuelve por la misma calle
    const prox = this.paradas[this.hechas], ult = this.paradas[this.hechas - 1], desde = ult?.d ?? 0, tope = prox ? Math.min(this.ruta.total, prox.d + 5) : this.ruta.total;
    let q = proyecta(this.ruta.puntos, this.ruta.acum, p, Math.max(desde, this.d - atras), Math.min(tope, this.d + delante));
    const alReves = l.rumbo !== null && this.v > 4 && q.lejos < margen && Math.abs(giro(q.rumbo, l.rumbo)) > 120;
    if ((q.lejos > margen || alReves) && this.fuera >= 1) { const g = proyecta(this.ruta.puntos, this.ruta.acum, p, desde, tope); if (g.lejos < margen * 0.6 && (l.rumbo === null || this.v < 4 || Math.abs(giro(g.rumbo, l.rumbo)) < 60)) q = g; }
    // Pasarse un giro se nota antes en otras cosas que en los metros: separado de la ruta (mas de lo que suele bailar hoy la senal) y mirando a otro lado, sin avanzar por ella o alejandose
    const pega = Math.max(GUIA.pegado, l.precision * 0.9, this.baile * 2.4), separado = this.v > 3 && l.precision < 25 && q.lejos > pega, torcido = separado && l.rumbo !== null && Math.abs(giro(q.rumbo, l.rumbo)) > GUIA.torcido;
    const raro = separado && hueco < 3 && !primera && (q.d - this.d < this.v * hueco * 0.3 || q.lejos > this.lejos + 2); this.sospecha = raro ? this.sospecha + 1 : 0; if (!separado) this.baile += (q.lejos - this.baile) * 0.08; this.lejos = q.lejos;
    const mal = q.lejos > margen || torcido || this.sospecha >= 2 || (alReves && Math.abs(giro(q.rumbo, l.rumbo!)) > 120);
    if (prox) { const ya = !mal && prox.d - q.d < 12, lejosDe = metros(p, prox.punto); if (ya || (prox.d - this.d < GUIA.antes && ((mal && this.fuera >= 1 && lejosDe < GUIA.junto) || (this.v < 1 && lejosDe < GUIA.pararse)))) { this.t = l.t; this.ultima = l.t; this.paradaHecha(); this.pos = p; if (l.rumbo !== null && this.v > 1.5) this.rum = l.rumbo; return this.estado('ruta', null); } }
    // en la parada se entra, se maniobra y se sale: mientras no se aleje, ni avisos ni rutas nuevas
    if (mal && ult && this.d < ult.d + GUIA.junto && metros(p, ult.punto) < GUIA.junto) { this.t = l.t; this.ultima = l.t; this.fuera = 0; this.sospecha = 0; this.pos = p; if (l.rumbo !== null && this.v > 1.5) this.rum = l.rumbo; return this.estado('ruta', null); }
    // aparcar cerca del destino es haber llegado
    if (mal && this.ruta.total - this.d < GUIA.antes && metros(p, this.ruta.puntos[this.ruta.puntos.length - 1]!) < GUIA.junto * 0.75) { this.t = l.t; this.ultima = l.t; this.fuera = 0; this.d = this.ruta.total; this.pos = p; return this.estado('ruta', null); }
    this.t = l.t; this.ultima = l.t; let recalcular: Estado['recalcular'] = null;
    if (mal) {
      this.fuera++; this.pos = p; if (l.rumbo !== null && this.v > 1.5) this.rum = l.rumbo;
      if (this.fuera >= GUIA.lecturasFuera && this.v > 1 && l.t - this.ultRecalculo > GUIA.entreRecalculos) {
        this.ultRecalculo = l.t; recalcular = { desde: p, rumbo: l.rumbo };
        if (l.t - this.ultAvisoFuera > GUIA.entreAvisosFuera) { this.ultAvisoFuera = l.t; this.cola.push(suceso('fuera', this.a.caracter, this.veces.fuera++)); }
      }
      return this.estado(this.fuera >= GUIA.lecturasFuera ? 'fuera' : 'ruta', recalcular);
    }
    this.fuera = 0; this.d = q.d; this.pos = puntoEn(this.ruta.puntos, this.ruta.acum, q.d); this.rum = rumboEn(this.ruta.puntos, this.ruta.acum, q.d, 6);
    return this.estado('ruta', null);
  }
  /** Llamar cada segundo aunque no llegue senal: en los tuneles se sigue avanzando a la ultima velocidad. */
  reloj(t: number): Estado {
    const dt = t - this.t; if (dt <= 0) return this.estado(this.situ(), null); this.t = t;
    const sin = t - this.ultima; if (sin < GUIA.sinSenal || this.ultima < -1e8) return this.estado(this.situ(), null);
    const tunel = this.ruta.tramos.some((x) => x.tunel && x.fin > this.d - 20 && x.ini < this.d + 90);
    if (!this.sinSenal) { this.sinSenal = true; if (!tunel) this.cola.push(suelta('sin_senal')); this.limEntrada = tramoEn(this.ruta, this.d).limite; this.d += this.v * Math.min(sin - dt, 5); }
    if (this.fuera < GUIA.lecturasFuera && (tunel || sin < 90)) { const l = tramoEn(this.ruta, this.d).limite, k = l && this.limEntrada ? Math.min(1.35, Math.max(0.6, l / this.limEntrada)) : 1; this.d = Math.min(this.ruta.total - 5, this.paradas[this.hechas]?.d ?? Infinity, this.d + this.v * k * dt); this.pos = puntoEn(this.ruta.puntos, this.ruta.acum, this.d); this.rum = rumboEn(this.ruta.puntos, this.ruta.acum, this.d, 6); }
    return this.estado('sinSenal', null);
  }
  /** El radar que viene. Se avisa una vez, sin quitarle el sitio a ninguna nota; en la pantalla se ve siempre. */
  private radarCerca(): RadarEnRuta | null { return this.radares.find((r) => r.d > this.d - 5) ?? null; }
  /** Tiempo al volante. Parar diez minutos seguidos cuenta como descanso. */
  private cuenta() {
    const dt = this.antesT < 0 ? 0 : Math.max(0, this.t - this.antesT); this.antesT = this.t; if (this.v < 1) { this.quieto += dt; if (this.quieto >= GUIA.esDescanso) this.alVolante = 0; } else this.quieto = 0;
    this.alVolante += dt; if (this.a.descanso && this.alVolante >= GUIA.cadaDescanso) { this.alVolante = 0; this.descansos++; this.cola.push(suelta('descanso', 1)); }
  }
  /** Recta de verdad: fuera de la ciudad, en marcha y sin ninguna curva delante, se cante o no. */
  private enRecta(via: Via): boolean { const f = this.d + Math.max(GUIA.recta, this.v * GUIA.rectaSegundos); return via !== 'ciudad' && this.v > 8 && !this.ruta.curvas.some((c) => c.n < 6 && c.fin > this.d && c.ini < f); }
  private situ(): Estado['situacion'] { return this.llegado ? 'llegada' : this.fuera >= GUIA.lecturasFuera ? 'fuera' : this.sinSenal ? 'sinSenal' : 'ruta'; }

  private estado(s: Estado['situacion'], recalcular: Estado['recalcular']): Estado {
    const tr = tramoEn(this.ruta, this.d), falta = Math.max(0, this.ruta.total - this.d);
    if (s === 'ruta' && !this.llegado && falta < GUIA.meta + Math.min(12, this.v * 1.5)) { this.llegado = true; this.cola.push(suceso('meta', this.a.caracter, Math.floor(this.ruta.total))); }
    if (this.llegado && s !== 'fuera') s = 'llegada';
    // limite: aviso suave, solo si se mantiene
    const lim = tr.limite, kmh = this.v * 3.6, pasado = lim !== null && s === 'ruta' && kmh > lim + Math.max(GUIA.sobreLimite, lim * GUIA.sobreLimiteTanto);
    if (!pasado) this.desdeLimite = -1; else if (this.desdeLimite < 0) this.desdeLimite = this.t;
    if (pasado && this.a.avisoLimite && this.t - this.desdeLimite >= GUIA.segundosSobreLimite && this.t - this.ultLimite > GUIA.entreAvisosLimite && this.t >= this.loc.libreEn && !this.cola.length) { this.ultLimite = this.t; const b = broma('limite', this.veces.limite); this.cola.push(this.a.bromas && this.loc.libre(this.d, this.v, duracion(b.piezas, this.ritmo)) ? b : suceso('limite', this.a.caracter, this.veces.limite)); this.veces.limite++; }
    this.cuenta();
    const rad = s === 'ruta' || s === 'sinSenal' ? this.radarCerca() : null, faltaR = rad ? rad.d - this.d : 0;
    // hablar: primero las notas del camino; lo demas, cuando haya hueco
    let hablar: Frase | null = null;
    if (s === 'ruta' || s === 'sinSenal') hablar = this.loc.toca(this.d, this.v, this.t);
    if (!hablar && rad && this.t >= this.loc.libreEn && this.v > 3 && this.t - (this.dichos.get(rad.clave) ?? -1e9) > 300 && faltaR < Math.max(GUIA.radarMinimo, this.v * GUIA.radarAntes) && faltaR > this.v * GUIA.radarTarde) {
      const f = suelta('radar', 2), seg = duracion(f.piezas, this.ritmo); if (this.loc.libre(this.d, this.v, seg)) { hablar = f; this.dichos.set(rad.clave, this.t); this.loc.libreEn = this.t + seg; }
    }
    if (!hablar && this.cola.length && this.t >= this.loc.libreEn) { hablar = this.cola.shift()!; this.loc.libreEn = this.t + duracion(hablar.piezas, this.ritmo); }
    if (!hablar && s === 'ruta' && this.a.bromas && !this.cola.length && !pasado && this.t >= this.loc.libreEn && this.t - this.ultBroma > GUIA.entreBromas && this.enRecta(tr.via)) {
      const b = broma('recta', this.veces.broma), seg = duracion(b.piezas, this.ritmo); if (this.loc.libre(this.d, this.v, seg)) { hablar = b; this.veces.broma++; this.ultBroma = this.t; this.loc.libreEn = this.t + seg; }
    }
    const i = this.notas.findIndex((n) => (n.clase === 'curva' ? n.fin : n.d) > this.d + 1), resto = i < 0 ? [] : this.notas.slice(i, i + 3);
    return { posicion: this.pos, rumbo: this.rum, d: this.d, falta, segundos: this.ruta.total ? (this.ruta.segundos * falta) / this.ruta.total : 0, velocidad: this.v, limite: lim, via: tr.via, actual: resto[0] ?? null, siguientes: resto.slice(1), pasado: pasado && this.t - this.desdeLimite >= GUIA.segundosSobreLimite, situacion: s, hablar, recalcular, radar: rad && faltaR < GUIA.radarSeVe ? { falta: Math.max(0, faltaR), limite: rad.limite } : null, descanso: this.descansos };
  }
}
