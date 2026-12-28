import { Asset } from 'expo-asset';
import Copiloto from '../../modules/copiloto';
import { SONIDOS } from './sonidos';
import type { OpcionesVoz, Trozo, VozMovil } from './voz.tipos';
// Habla con el modulo propio (modules/copiloto): junta grabaciones y voz del movil en una sola frase y baja la musica mientras dura.
const local = async (a: number | string) => (typeof a === 'string' ? a : (await Asset.fromModule(a).downloadAsync()).localUri!);
export async function voces(): Promise<VozMovil[]> { return Copiloto.voces(); }
export async function habla(t: Trozo[], o: OpcionesVoz): Promise<void> { const p: { archivo?: string; texto?: string }[] = []; for (const x of t) p.push(x.archivo !== undefined ? { archivo: await local(x.archivo) } : { texto: x.texto! }); await Copiloto.habla(p, o.voz, o.ritmo, o.tono, o.volumen, o.bajarMusica); }
export async function calla(): Promise<void> { await Copiloto.calla(); }
export async function suena(s: keyof typeof SONIDOS, volumen: number): Promise<void> { await Copiloto.suena(await local(SONIDOS[s]), volumen); }
/** Deja los pitidos cargados para que no lleguen tarde. */
export async function calienta(): Promise<void> { await Promise.all(Object.values(SONIDOS).map(local)); }
