// La salida: rojo, tres pitidos separados un segundo; con el tercero, mas agudo, verde. Solo con el coche parado.
export type PasoSalida = { ms: number; luz: 'rojo' | 'verde'; pitido: 'normal' | 'agudo' | null; dados: number };
export const PASOS: PasoSalida[] = [
  { ms: 0, luz: 'rojo', pitido: null, dados: 0 }, { ms: 900, luz: 'rojo', pitido: 'normal', dados: 1 }, { ms: 1900, luz: 'rojo', pitido: 'normal', dados: 2 }, { ms: 2900, luz: 'verde', pitido: 'agudo', dados: 3 },
];
export const FIN_SALIDA = 3700;
export const PARADO = 1.4;   // m/s: por debajo de esto el GPS baila aunque el coche este quieto
export function sePuedeSalir(velocidad: number | null): boolean { return velocidad === null || velocidad < PARADO; }
/** Se ensena solo al empezar el viaje, si no se ha quitado en ajustes. Nunca al recalcular. */
export const hayQueEnsenarlo = (activado: boolean, recalculando: boolean): boolean => activado && !recalculando;
