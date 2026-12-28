import { SERVIDOR } from '../config';
export async function letrasDelMapa(): Promise<string> { return `${SERVIDOR}/letras/{fontstack}/{range}.pbf`; }
