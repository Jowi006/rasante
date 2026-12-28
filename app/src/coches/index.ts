import { JUEGOS } from './indice';
export const FOTOGRAMAS = 16;
export interface CocheMio { id: string; nombre: string; giros: string[]; muestra: string }
let mios: CocheMio[] = [];
/** Los que ha anadido la persona: sus fotos estan guardadas en el movil. */
export function ponMios(c: CocheMio[]) { mios = c; }
export const MODELOS: [string, string][] = [['compacto', 'Compacto'], ['berlina', 'Berlina'], ['suv', 'SUV']];
export const juegoDe = (modelo: string, color: string): string => { color = { coral: 'rojo', arena: 'amarillo', verde: 'naranja' }[color] ?? color; return mios.some((m) => m.id === modelo) ? modelo : JUEGOS[`${modelo}-${color}`] ? `${modelo}-${color}` : 'compacto-rojo'; };
const uri = (x: number) => { const y = x as unknown as { uri?: string } | string | number; return typeof y === 'object' && y.uri ? y.uri : y; };
export const fotogramas = (juego: string): (string | number)[] => mios.find((m) => m.id === juego)?.giros ?? JUEGOS[juego]!.giros.map((x) => uri(x) as string | number);
export const muestra = (juego: string): number | { uri: string } => { const m = mios.find((x) => x.id === juego); return m ? { uri: m.muestra } : JUEGOS[juego]!.muestra; };
