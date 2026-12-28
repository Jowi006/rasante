// Tipos comunes del nucleo. Aqui no se importa nada del movil: todo se puede probar en el ordenador.
export type LatLon = [number, number];
export type Lado = 'derecha' | 'izquierda';
export type Dureza = 1 | 2 | 3 | 4 | 5 | 6;
export type Via = 'ciudad' | 'carretera' | 'autopista';
export type Nivel = 'pocas' | 'normal' | 'todas';
export type Caracter = 'serio' | 'animado' | 'gracioso';

export interface Curva {
  lado: Lado; n: Dureza; ini: number; fin: number; angulo: number; radio: number;
  larga: boolean; corta: boolean; forma: '' | 'abre' | 'cierra'; horquilla: boolean;
}
export type ClaseManiobra = 'salida' | 'giro' | 'rotonda' | 'desvio' | 'incorporacion' | 'recto' | 'ferri' | 'parada' | 'meta';
export interface Maniobra {
  clase: ClaseManiobra; d: number; fin: number; lado: Lado | '' ; n: Dureza; hacia: string; ref: string; numSalida: number; cartel: string; cambioDeSentido: boolean; sale: boolean;
}
export interface Tramo { ini: number; fin: number; via: Via; limite: number | null; tunel: boolean; rotonda: boolean; tierra: boolean; peaje: boolean; enlace: boolean; nombre: string }
export interface Ruta {
  puntos: LatLon[]; acum: number[]; total: number; segundos: number;
  maniobras: Maniobra[]; tramos: Tramo[]; curvas: Curva[]; peaje: boolean; ferri: boolean; tierra: boolean;
}
export type Nota =
  | { clase: 'curva'; d: number; fin: number; curva: Curva }
  | { clase: 'maniobra'; d: number; fin: number; m: Maniobra };

export interface AjustesCopiloto { nivel: Nivel; rally: boolean; caracter: Caracter; avisoLimite: boolean; bromas: boolean; radares: boolean; descanso: boolean }
export const AJUSTES_COPILOTO: AjustesCopiloto = { nivel: 'normal', rally: true, caracter: 'serio', avisoLimite: true, bromas: false, radares: false, descanso: false };
