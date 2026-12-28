import { SERVIDOR } from '../config';
import type { Motor } from '../nucleo/planifica';
const pide = async (q: string, b: string) => { const r = await fetch(SERVIDOR + q, { method: 'POST', body: b }), t = await r.text(); if (!r.ok) throw new Error(t); return t; };
export const motor: Motor = { ruta: (j) => pide('/route', j), atributos: (j) => pide('/trace_attributes', j) };
export async function recargaMotor(): Promise<void> { /* el servidor ya las tiene */ }
