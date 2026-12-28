export interface Fotos { giros: string[]; muestra: string }
export interface PropsEstudio { glb: string; giro: number; alTerminar: (f: Fotos) => void; alFallar: (m: string) => void }
export const TOPE = 40e6;
export const nombreDe = (f: string) => f.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 18) || 'Mi coche';
