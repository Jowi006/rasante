import type { Caracter, Curva, Lado, Maniobra } from './tipos.ts';
// Convierte notas en frases. Cada frase es una lista de piezas: si la voz elegida tiene la pieza grabada, suena la grabacion;
// si no (y siempre en los nombres de calles), la dice la voz del movil.
export interface Pieza { id: string; texto: string }
export interface Frase { piezas: Pieza[]; clave: string; prioridad: number }

const NUM = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis'], ORD = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava'];
export const DISTANCIAS: [number, string][] = [[30, 'Treinta'], [40, 'Cuarenta'], [50, 'Cincuenta'], [60, 'Sesenta'], [80, 'Ochenta'], [100, 'Cien'], [120, 'Ciento veinte'], [150, 'Ciento cincuenta'], [200, 'Doscientos'],
  [250, 'Doscientos cincuenta'], [300, 'Trescientos'], [400, 'Cuatrocientos'], [500, 'Quinientos'], [600, 'Seiscientos'], [800, 'Ochocientos'], [1000, 'Mil'], [1500, 'Mil quinientos'], [2000, 'Dos mil']];
export function redondea(m: number): number { let r = DISTANCIAS[0]!; for (const d of DISTANCIAS) if (Math.abs(d[0] - m) < Math.abs(r[0] - m)) r = d; return r[0]; }

const L = (l: Lado) => (l === 'derecha' ? 'd' : 'i'), May = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const p = (id: string): Pieza => ({ id, texto: CATALOGO[id]! });
const nombre = (t: string): Pieza => ({ id: '', texto: t.replace(/([A-Z])-(\d)/g, '$1 $2') });

/** Todas las piezas que se pueden grabar. De aqui sale voces/frases.csv. */
export const CATALOGO: Record<string, string> = {};
for (const [m, t] of DISTANCIAS) { CATALOGO[`m${m}`] = `${t}.`; CATALOGO[`en${m}`] = m === 1000 ? 'En un kilómetro,' : m === 2000 ? 'En dos kilómetros,' : m === 1500 ? 'En kilómetro y medio,' : `En ${t.toLowerCase()} metros,`; }
for (const l of ['derecha', 'izquierda'] as Lado[]) {
  for (let n = 1; n <= 6; n++) { CATALOGO[`c${L(l)}${n}`] = `${May(l)} ${NUM[n]}`; CATALOGO[`y${L(l)}${n}`] = `${l === 'izquierda' ? 'e' : 'y'} ${l} ${NUM[n]}`; }
  CATALOGO[`c${L(l)}h`] = `Horquilla ${l}`; CATALOGO[`y${L(l)}h`] = `y horquilla ${l}`;
  CATALOGO[`gira_${L(l)}`] = `gira a la ${l}`; CATALOGO[`ahora_${L(l)}`] = `Ahora, ${l}.`; CATALOGO[`sal_${L(l)}`] = `sal por la ${l}`; CATALOGO[`mant_${L(l)}`] = `mantente a la ${l}`;
  CATALOGO[`luego_${L(l)}`] = `y enseguida, ${l}.`; CATALOGO[`luegom_${L(l)}`] = `y enseguida, mantente a la ${l}.`; CATALOGO[`meta_${L(l)}`] = `El destino está a la ${l}.`; CATALOGO[`parada_${L(l)}`] = `La parada está a la ${l}.`;
}
for (let n = 1; n <= 8; n++) CATALOGO[`rot${n}`] = `En la rotonda, ${ORD[n]} salida`;
Object.assign(CATALOGO, {
  larga: 'larga', corta: 'corta', abre: 'abre', cierra: 'cierra', hacia: 'hacia', cruce: 'Atención, cruce.', rot0: 'Atención, rotonda.', rot_vuelta: 'En la rotonda, cambio de sentido', luego_rot: 'y enseguida, rotonda.',
  vuelta: 'cambia de sentido cuando puedas', incorpora: 'incorpórate con cuidado', ferri: 'Atención, embarque del ferri.', ahora_sal: 'Sal ahora.', sigue: 'Sigue recto.', sin_senal: 'Sin señal. Sigo de memoria.', con_senal: 'Vuelve la señal.',
  recalculo: 'Recalculo.', en_parada: 'Parada hecha. Cuando quieras, seguimos.', sin_ruta: 'No encuentro camino por aquí.',
  serio_vamos1: 'Empezamos.', serio_vamos2: 'En marcha.', serio_fuera1: 'Nos hemos salido. Busco otro camino.', serio_fuera2: 'Cambio de ruta.', serio_meta1: 'Hemos llegado.', serio_meta2: 'Destino.', serio_limite1: 'Atención al límite.', serio_limite2: 'Vas por encima del límite.',
  animado_vamos1: '¡Vamos allá!', animado_vamos2: '¡Listos, a rodar!', animado_fuera1: 'Nada, por aquí también se llega. Busco camino.', animado_fuera2: 'Tranquilo, lo arreglo ahora mismo.', animado_meta1: '¡Hemos llegado! Buen viaje.', animado_meta2: '¡Ya estamos! Bien hecho.', animado_limite1: 'Aflojamos un poquito.', animado_limite2: 'Un poco más suave, vamos bien.',
  gracioso_vamos1: 'Cinturón puesto y manos al volante. Vamos.', gracioso_vamos2: 'Arrancamos. Yo canto, tú conduces.', gracioso_fuera1: 'Ese desvío no lo tenía apuntado. Busco otro.', gracioso_fuera2: 'Vale, turismo improvisado. Recalculo.', gracioso_meta1: 'Hemos llegado. Las propinas, al copiloto.', gracioso_meta2: 'Fin del viaje. Ya puedes aplaudir.', gracioso_limite1: 'Esto es una carretera, no un tramo. Más despacio.', gracioso_limite2: 'Que las señales también cuentan. Afloja.',
  radar: 'Radar fijo más adelante.', descanso: 'Llevas un buen rato al volante. ¿Paramos a descansar?',
  // bromas aprobadas una a una por la persona (29/12/2026). Las de recta, sin nada cerca que cantar; las de limite piden aflojar
  broma_recta1: 'El copiloto tiene un poco de plumilla.', broma_recta2: 'Si ves una vaca, salúdala de mi parte.', broma_recta3: 'Recto, recto y recto. Menudo trabajo el mío.', broma_recta4: 'Tranquilo, no me he ido. Es que no hay nada que contar.', broma_recta5: 'Quien elige la música, paga el café.',
  broma_limite1: '¿El conductor es Alonso, o por qué corres tanto? Afloja un poco.', broma_limite2: 'Que el bar no cierra. Más despacio.', broma_limite3: 'Mi madre conduce más tranquila. Y llega.',
});
/** La broma numero `vez`: se dicen todas antes de repetir. La clave es la del suceso: «limite» sigue siendo el aviso de limite. */
export const broma = (que: 'recta' | 'limite', vez: number): Frase => { const n = Object.keys(CATALOGO).filter((k) => k.startsWith(`broma_${que}`)).length; return { piezas: [p(`broma_${que}${(vez % n) + 1}`)], clave: que === 'limite' ? 'limite' : 'broma', prioridad: 1 }; };
export type Suceso = 'vamos' | 'fuera' | 'meta' | 'limite';
export const suceso = (que: Suceso, c: Caracter, vez: number): Frase => ({ piezas: [p(`${c}_${que}${(vez % 2) + 1}`)], clave: que, prioridad: que === 'limite' ? 1 : 3 });
/** Lo que contesta al decirle un viaje. Lo lee la voz del movil, porque lleva nombres. */
export const viajeDicho = (destino: string, paradas: string[]): Frase => ({ piezas: [nombre(`Vamos a ${destino}${paradas.length ? `, pasando por ${paradas.length > 1 ? `${paradas.slice(0, -1).join(', ')} y ${paradas[paradas.length - 1]}` : paradas[0]}` : ''}.`)], clave: 'viaje', prioridad: 2 });
export const suelta = (id: string, prioridad = 2): Frase => ({ piezas: [p(id)], clave: id, prioridad });

export function piezasDeCurva(c: Curva, metros: number, unida = false): Pieza[] {
  const o: Pieza[] = []; if (!unida && metros >= 25) o.push(p(`m${redondea(metros)}`));
  o.push(p(`${unida ? 'y' : 'c'}${L(c.lado)}${c.horquilla ? 'h' : c.n}`)); if (c.larga) o.push(p('larga')); if (c.corta) o.push(p('corta')); if (c.forma) o.push(p(c.forma)); return o;
}
const rumboA = (m: Maniobra): Pieza[] => { const h = m.clase === 'desvio' ? m.cartel || m.ref || m.hacia : m.hacia || m.ref || m.cartel; return h ? [p('hacia'), nombre(h)] : []; };

/** cuando: 'lejos' y 'cerca' llevan la frase entera; 'ya' es el recordatorio corto. */
export function piezasDeManiobra(m: Maniobra, metros: number, rally: boolean, cuando: 'lejos' | 'cerca' | 'ya'): Pieza[] {
  const l = m.lado ? L(m.lado) : 'd', d = metros >= 25 ? [p(`${rally ? 'm' : 'en'}${redondea(metros)}`)] : [];
  switch (m.clase) {
    case 'giro':
      if (m.cambioDeSentido) return [...d, p('vuelta')];
      if (cuando === 'ya') return [p(`ahora_${l}`)];
      return rally ? [...d, p('cruce'), p(`c${l}${m.n}`), ...rumboA(m)] : [...d, p(`gira_${l}`), ...rumboA(m)];
    case 'rotonda': { const s = m.numSalida >= 1 && m.numSalida <= 8 ? p(`rot${m.numSalida}`) : p('rot0'); return cuando === 'ya' ? [s] : [...d, s, ...(cuando === 'cerca' ? rumboA(m) : [])]; }
    case 'desvio': if (cuando === 'ya') return [m.sale ? p('ahora_sal') : p(`mant_${l}`)]; return [...d, p(`${m.sale ? 'sal' : 'mant'}_${l}`), ...rumboA(m)];
    case 'incorporacion': return cuando === 'cerca' ? [p('incorpora')] : [];
    case 'ferri': return cuando === 'ya' ? [] : [...d, p('ferri')];
    case 'meta': case 'parada': return cuando === 'cerca' && m.lado ? [...d, p(`${m.clase}_${l}`)] : [];
    default: return [];
  }
}
export const luego = (m: Maniobra): Pieza[] => (m.clase === 'rotonda' ? [p('luego_rot')] : m.clase === 'giro' && m.lado && !m.cambioDeSentido ? [p(`luego_${L(m.lado)}`)] : m.clase === 'desvio' && m.lado ? [p(`luegom_${L(m.lado)}`)] : []);

/** Texto seguido, con la puntuacion en su sitio, para la voz del movil y para la pantalla. */
export function textoDe(ps: Pieza[]): string {
  let s = '';
  ps.forEach((x, i) => { const t = x.texto, ant = ps[i - 1]; if (!i) { s = t; return; } const pega = ['larga', 'corta', 'abre', 'cierra'].includes(x.id) ? ', ' : /[.,]$/.test(s) ? ' ' : /^[ye] /.test(t) || x.id === 'hacia' || ant?.id === 'hacia' ? ' ' : '. ';
    s += pega + (/\.\s$/.test(s + pega) ? May(t) : t); });
  return /[.!?]$/.test(s) ? s : s + '.';
}
let medidas: Record<string, number> = {};
/** Lo que dura de verdad cada pieza de la voz grabada elegida. Vacio: habla el movil y se calcula por las letras. */
export const ponMedidas = (m: Record<string, number> | undefined) => { medidas = m ?? {}; };
/** Segundos que tarda en decirse, a velocidad normal. Medido por lo alto a proposito. */
export const duracion = (ps: Pieza[], velocidad = 1): number => (0.25 + ps.reduce((s, x) => s + (medidas[x.id] !== undefined ? medidas[x.id]! + 0.06 : 0.12 + x.texto.length * 0.062), 0)) / velocidad;
