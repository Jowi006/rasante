// Forma comparable de un nombre. Tiene que dar lo mismo que mapas/normaliza.py (pruebas/datos/normaliza.json lo vigila).
const ABREV: Record<string, string> = { c: 'calle', cl: 'calle', av: 'avenida', avd: 'avenida', avda: 'avenida', pl: 'plaza', pza: 'plaza', plz: 'plaza', ctra: 'carretera', crta: 'carretera', cta: 'cuesta', pso: 'paseo', pg: 'poligono', pol: 'poligono', trv: 'travesia', tr: 'travesia', urb: 'urbanizacion', sta: 'santa', sto: 'santo', gral: 'general', dr: 'doctor', ntra: 'nuestra', sra: 'senora', cno: 'camino', rda: 'ronda', 'bº': 'barrio' };
export function normaliza(s: string): string {
  s = s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/\p{Mn}/gu, '');
  s = s.replace(/\bc\/\s*/g, 'calle ').replace(/[^a-z0-9ºª]+/g, ' ').replace(/\b([a-z]{1,3}) (\d+)\b/g, '$1$2');
  return s.split(' ').filter(Boolean).map((p) => ABREV[p] ?? p).join(' ');
}
const SONIDOS: [string, string][] = [['tx', 'X'], ['ch', 'X'], ['ts', 's'], ['tz', 's'], ['sh', 's'], ['ny', 'n'], ['ll', 'y'], ['qu', 'k'], ['gue', 'Ge'], ['gui', 'Gi'], ['ge', 'je'], ['gi', 'ji'], ['ce', 'se'], ['ci', 'si'], ['ph', 'f'], ['h', ''], ['v', 'b'], ['w', 'b'], ['z', 's'], ['x', 's'], ['c', 'k'], ['q', 'k'], ['G', 'g'], ['X', 'x']];
export function fonetica(n: string): string {
  return n.split(' ').filter(Boolean).map((p) => {
    if (/^\d/.test(p) || /^[a-z]{1,3}\d+$/.test(p)) return p;
    for (const [a, b] of SONIDOS) p = p.split(a).join(b);
    return p.replace(/(.)\1+/g, '$1');
  }).filter(Boolean).join(' ');
}
/** Letras de diferencia entre dos palabras (cambiar, quitar, poner o bailar dos). Para en cuanto pasa del tope. */
export function diferencia(a: string, b: string, tope = 3): number {
  if (Math.abs(a.length - b.length) > tope) return tope + 1;
  let p2: number[] = [], p1 = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const f = [i]; let min = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(p1[j]! + 1, f[j - 1]! + 1, p1[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2]! + 1);
      f.push(v); if (v < min) min = v;
    }
    if (min > tope) return tope + 1; p2 = p1; p1 = f;
  }
  return p1[b.length]!;
}
