import type { Lectura } from '../nucleo/guia';
// En el ordenador no hay GPS: se esta en la Plaza de la Virgen Blanca de Vitoria y los viajes los mueve el simulador.
// Para probar otra zona: globalThis.rasanteAqui = [lat, lon] antes de abrir.
const [lat, lon] = (globalThis as { rasanteAqui?: [number, number] }).rasanteAqui ?? [42.84655, -2.67325];
const AQUI: Lectura = { lat, lon, precision: 8, velocidad: 0, rumbo: null, t: 0 };
export const permiso = async () => true;
export const dondeEstoy = async (): Promise<Lectura | null> => AQUI;
export async function mira(f: (l: Lectura) => void): Promise<() => void> { f(AQUI); return () => {}; }
export async function empieza(_f: (l: Lectura) => void): Promise<void> { /* lo mueve el simulador */ }
export async function termina(): Promise<void> { /* nada */ }
