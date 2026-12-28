import type { Base } from '../nucleo/busqueda';
import type { FuenteMapa } from '../ui/estiloMapa';
export interface InfoZona { id: string; nombre: string; edicion: string; formato: number; caja: [number, number, number, number]; contorno: [number, number][]; bytes: number; lugares: number; portales: number }
export interface ZonaCatalogo { id: string; nombre: string; edicion: string; bytes: number; url: string }
export interface Zona { info: InfoZona; base: Base; fuente: FuenteMapa }
export const FORMATO = 1;
/** La zona que va dentro de la aplicacion sobra en cuanto se descarga la comunidad que la contiene. */
export const DENTRO: Record<string, string> = { alava: 'pais-vasco' };
