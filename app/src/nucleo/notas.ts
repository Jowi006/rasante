import { tramoEn } from './ruta.ts';
import type { AjustesCopiloto, Curva, Nota, Ruta, Via } from './tipos.ts';
// Decide que se canta y que no. Los desvios se cantan siempre; las curvas, segun el nivel y la via.

export function seCanta(c: Curva, via: Via, a: AjustesCopiloto): boolean {
  if (!a.rally || via === 'autopista') return false;
  if (via === 'ciudad') return a.nivel === 'todas' && c.n <= 2;
  if (a.nivel === 'pocas') return c.n <= 3;
  if (a.nivel === 'normal') return c.n <= 4 || (c.n === 5 && (c.larga || c.forma === 'cierra'));
  return true;
}
export function notasDe(r: Ruta, a: AjustesCopiloto): Nota[] {
  const m: Nota[] = r.maniobras.filter((x) => !['salida', 'recto'].includes(x.clase) && !(x.clase === 'desvio' && !x.lado)).map((x) => ({ clase: 'maniobra', d: x.d, fin: x.fin, m: x }));
  const c: Nota[] = r.curvas.filter((k) => { const t = tramoEn(r, (k.ini + k.fin) / 2); return !t.enlace && seCanta(k, t.via, a); }).map((k) => ({ clase: 'curva', d: k.ini, fin: k.fin, curva: k }));
  return [...m, ...c].sort((p, q) => p.d - q.d || (p.clase === 'maniobra' ? -1 : 1));
}
