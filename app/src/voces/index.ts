import { INDICE } from './indice';
/** Paquetes de voz grabados. Los anade voces/generar_voces.mjs, uno por carpeta. */
export interface Paquete { nombre: string; caracter: string; segundos?: Record<string, number>; piezas: Record<string, number> }
export const PAQUETES: Record<string, Paquete> = INDICE;
