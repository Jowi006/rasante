import fs from 'node:fs';
import path from 'node:path';
import { construyeRuta } from '../app/src/nucleo/ruta.ts';
import { Guia, type Estado, type Lectura } from '../app/src/nucleo/guia.ts';
import { recorre, type OpcionesSim } from '../app/src/nucleo/simulador.ts';
import { duracion, textoDe } from '../app/src/nucleo/frases.ts';
import { AJUSTES_COPILOTO, type AjustesCopiloto, type Ruta } from '../app/src/nucleo/tipos.ts';
export const DATOS = path.join(import.meta.dirname, 'datos');
export const RUTAS: string[] = fs.readdirSync(path.join(DATOS, 'rutas')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
export function lee(id: string): { nombre: string; tipo: string; ruta: Ruta } { const j = JSON.parse(fs.readFileSync(path.join(DATOS, 'rutas', id + '.json'), 'utf8')); return { nombre: j.nombre, tipo: j.tipo, ruta: construyeRuta(j.ruta.trip, j.atributos) }; }
export interface Dicho { t: number; fin: number; d: number; texto: string; clave: string; v: number }
export function viaje(ruta: Ruta, a: Partial<AjustesCopiloto> = {}, sim: OpcionesSim = {}, alPasar?: (e: Estado, s: { t: number; d: number; lectura: Lectura | null }, g: Guia) => void) {
  const g = new Guia(ruta, { ...AJUSTES_COPILOTO, avisoLimite: false, ...a }), dichos: Dicho[] = []; let ultimo: Estado | null = null, segundos = 0; const paso: [number, number][] = [];
  for (const s of recorre(ruta, sim)) {
    const e = s.lectura ? g.gps(s.lectura) : g.reloj(s.t); ultimo = e; segundos = s.t; paso.push([s.d, s.t]);
    if (e.hablar) dichos.push({ t: s.t, fin: s.t + duracion(e.hablar.piezas), d: s.d, texto: textoDe(e.hablar.piezas), clave: e.hablar.clave, v: e.velocidad });
    alPasar?.(e, s, g);
  }
  const cuando = (d: number) => paso.find((p) => p[0] >= d)?.[1] ?? segundos;
  return { g, dichos, ultimo: ultimo!, segundos, cuando };
}
