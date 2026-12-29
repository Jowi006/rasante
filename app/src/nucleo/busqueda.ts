import { metros } from './geo.ts';
import { diferencia, fonetica, normaliza } from './texto.ts';
import type { LatLon } from './tipos.ts';
// Buscador sin internet. Cada zona descargada es una base de datos con las tablas lugares, portales y busca (ver mapas/preparar.py).
export interface Base { zona: string; todas<T>(sql: string, args?: (string | number)[]): Promise<T[]> }
export interface Lugar { clave: string; zona: string; id: number; nombre: string; tipo: string; municipio: string; direccion: string; punto: LatLon; portal?: string; portales: number; lejos: number; puntos: number }
interface Fila { id: number; n: string; otros: string | null; k: string; mun: string; dir: string | null; la: number; lo: number; r: number; np: number }

export const CATEGORIAS: { id: string; nombre: string; tipos: string[]; palabras: string[] }[] = [
  { id: 'gasolinera', nombre: 'Gasolineras', tipos: ['gasolinera'], palabras: ['gasolinera', 'gasolina', 'repostar', 'gasoil'] },
  { id: 'comida', nombre: 'Restaurantes', tipos: ['comida'], palabras: ['restaurante', 'comer', 'bar', 'cafe', 'cafeteria', 'cenar'] },
  { id: 'tienda', nombre: 'Tiendas', tipos: ['tienda'], palabras: ['tienda', 'supermercado', 'compras'] },
  { id: 'fabrica', nombre: 'Fábricas', tipos: ['fabrica', 'empresa'], palabras: ['fabrica', 'empresa', 'poligono', 'taller'] },
  { id: 'salud', nombre: 'Hospitales', tipos: ['salud'], palabras: ['hospital', 'farmacia', 'medico', 'urgencias', 'ambulatorio'] },
  { id: 'aparcamiento', nombre: 'Aparcamientos', tipos: ['aparcamiento'], palabras: ['parking', 'aparcamiento', 'aparcar'] },
  { id: 'dormir', nombre: 'Hoteles', tipos: ['dormir'], palabras: ['hotel', 'hostal', 'camping', 'dormir'] },
  { id: 'carga', nombre: 'Cargadores', tipos: ['carga'], palabras: ['cargador', 'enchufe', 'electrolinera'] },
];
/** Entre las gasolineras hay talleres y puntos de carga mal apuntados: por el nombre se sabe lo que son. */
const CARGA = /charging|recarga|el[eé]ctrica|pulse|wenea|zunder|powerdot|tesla|iberdrola|ionity|endesa|wallbox|^edp$|^acciona/i, TALLER = /taller|frenos|recambio|carrocer|gara[jg]e|\bmotor\b|\bauto\b|centroauto|^auto-|car service|concesionari|mercedes|^itv\b|transportes|lavado|racing/i;
export const tipoReal = (k: string, n: string): string => (k !== 'gasolinera' ? k : CARGA.test(n) ? 'carga' : TALLER.test(n) ? 'empresa' : k);
/** «CRED PORTAL DE CASTILLA» o «E.S. RUIZ, S.A.» son nombres de papeles: se ensenan como los diria una persona. */
export function nombreClaro(k: string, n: string): string {
  if (k !== 'gasolinera') return n; let x = n.replace(/^(?:repsol\s+)?cred\s+/i, '').replace(/^(?:station servicio|estaciones de servicio|estaci[oó]n de servicio|estacion servicio|station|eess|e\.?\s?s\.?)(?:\s+|(?<=\.))/i, '').replace(/(?:,\s*|\s+)S\.?\s?[AL]\.?\s*$/i, '').replace(/[\s,]+$/, '').trim() || 'Gasolinera';
  if (x.length > (x === n ? 4 : 3) && x === x.toUpperCase()) x = x.toLowerCase().replace(/(^|[\s.\-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()).replace(/ (De|Del|La|Los|Las|El|Y) /g, (y) => y.toLowerCase());
  return /gasolin|repsol|cepsa|moeve|\bbp\b|shell|avia|galp|petronor|petroprix|ballenoil|plen|eroski|carrefour|beroil|campsa|low ?cost|total/i.test(x) ? x : `Gasolinera ${x}`;
}
const conMezcla = (t: string[]) => (t.some((x) => x === 'carga' || x === 'empresa') && !t.includes('gasolinera') ? [...t, 'gasolinera'] : t);
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'y', 'a', 'al', 'calle', 'numero', 'num', 'n']);
const COLS = 'l.id,l.n,l.otros,l.k,l.mun,l.dir,l.la,l.lo,l.r,l.np';

/** «calle dato 12, vitoria» -> {texto, numero} */
export function separaNumero(q: string): { texto: string; numero: string } {
  const m = q.match(/(?:^|[\s,])(?:n[ºo.]*\s*|numero\s+|número\s+)?(\d{1,4}\s?(?:bis|[a-zA-Z])?)(?=\s*(?:,|$)|\s+(?:en|de)\s)/);
  if (!m || /^\s*\d{5}\s*$/.test(q) || m.index === 0) return { texto: q, numero: '' };
  const antes = q.slice(0, m.index).trim(); if (!antes || /\b[A-Za-z]{1,3}[-\s]?$/.test(antes) && antes.length <= 3) return { texto: q, numero: '' };
  return { texto: `${antes} ${q.slice(m.index! + m[0].length)}`.replace(/[\s,]*,[\s,]*/g, ', ').replace(/^,|,\s*$/g, '').trim(), numero: m[1]!.toUpperCase().replace(/\s/g, '') };
}
/** De 0 a 1: cuanto se parece lo escrito al nombre. La ultima palabra puede estar a medias. */
export function parecido(q: string[], nombre: string[], municipio: string[] = []): number {
  let s = 0, peso = 0, propias = 0;
  q.forEach((p, i) => {
    const vacia = VACIAS.has(p) || p.length < 2, w = vacia ? 0.15 : 1, ultima = i === q.length - 1; peso += w;
    const uno = (n: string): number => {
      const tope = p.length <= 3 ? 0 : p.length <= 6 ? 1 : 2; if (n === p) return 1; if (n.startsWith(p) && p.length >= 2) return ultima ? 0.95 : 0.85; if (!tope) return 0;
      const d = diferencia(p, n, tope); if (d <= tope) return 0.88 - 0.13 * d;
      if (p.length >= 6 && n.length >= p.length * 0.75 && p.endsWith(n)) return 0.7; if (p.length >= 5 && n.endsWith(p)) return 0.78;
      return ultima && n.length > p.length && p.length >= 5 && diferencia(p, n.slice(0, p.length), 1) <= 1 ? 0.72 : 0;
    };
    const deNombre = Math.max(0, ...nombre.map(uno)), deSitio = Math.max(0, ...municipio.map(uno)) * 0.8; if (deNombre > 0.5 && !vacia) propias++;
    s += w * Math.max(deNombre, deSitio);
  });
  const v = peso ? s / peso : 0; return propias || q.every((p) => VACIAS.has(p)) ? v : v * 0.6;
}
/** «hospital txagorritxu» tambien vale para un sitio de salud que solo se llame Txagorritxu. */
const PALABRAS_DE: Record<string, string[]> = {}; for (const c of CATEGORIAS) for (const t of c.tipos) PALABRAS_DE[t] = [...(PALABRAS_DE[t] ?? []), ...c.palabras.map(fonetica)];
const trigramas = (s: string) => { const o = new Set<string>(); for (let i = 0; i + 3 <= s.length; i++) o.add(s.slice(i, i + 3)); return [...o]; };

export async function busca(bases: Base[], escrito: string, cerca: LatLon | null, op: { tipos?: string[]; maximo?: number; prefiere?: string[] } = {}): Promise<Lugar[]> {
  const { texto, numero } = separaNumero(escrito), norm = normaliza(texto), fon = fonetica(norm); if (fon.replace(/ /g, '').length < 2) return [];
  const palabras = fon.split(' ').filter((p) => !VACIAS.has(p)), base = palabras.length ? palabras : fon.split(' '), out: Lugar[] = [];
  // trigramas de palabras enteras; los de palabras vacias no aportan
  const tri = base.flatMap((p) => trigramas(p)).slice(0, 28), corta = !tri.length, tipos = op.tipos?.length ? ` AND l.k IN (${conMezcla(op.tipos).map((t) => `'${t.replace(/\W/g, '')}'`).join(',')})` : '';
  for (const b of bases) {
    const filas = corta
      ? await b.todas<Fila>(`SELECT ${COLS} FROM lugares l WHERE l.n LIKE ?${tipos} ORDER BY l.r LIMIT 60`, [`${texto.trim()}%`])
      : await b.todas<Fila>(`SELECT ${COLS} FROM busca JOIN lugares l ON l.id=busca.rowid WHERE busca MATCH ?${tipos} ORDER BY busca.rank LIMIT 400`, [tri.map((t) => `"${t}"`).join(' OR ')]);
    for (const f of filas) {
      f.k = tipoReal(f.k, f.n); if (op.tipos?.length && !op.tipos.includes(f.k)) continue;
      const punto: LatLon = [f.la, f.lo], lejos = cerca ? metros(cerca, punto) : 0, q = fon.split(' '), mun = [...fonetica(normaliza(f.mun)).split(' '), ...(PALABRAS_DE[f.k] ?? [])];
      let p = 0; [f.n, ...(f.otros?.split('|') ?? [])].forEach((n, i) => {
        const ns = fonetica(normaliza(n)).split(' ').filter(Boolean); let v = parecido(q, ns, mun) - (i ? 0.015 : 0); const utiles = ns.filter((x) => !VACIAS.has(x)).length || 1;
        if (v > 0.6) v += 0.12 * Math.min(1, base.length / utiles); if (v > p) p = v;
      });
      if (p < 0.6) continue;
      p += (6 - f.r) * 0.012 + (f.k === 'pueblo' ? 0.06 : f.k === 'calle' ? 0.02 : 0) - (cerca ? Math.min(0.14, Math.log10(1 + lejos / 1000) * 0.055) : 0) + (numero && f.np ? 0.05 : 0) + (op.prefiere?.includes(f.k) ? 0.1 : 0);
      out.push({ clave: `${b.zona}/${f.id}`, zona: b.zona, id: f.id, nombre: nombreClaro(f.k, f.n), tipo: f.k, municipio: f.mun, direccion: f.dir ?? '', punto, portales: f.np, lejos, puntos: p });
    }
  }
  out.sort((a, b) => b.puntos - a.puntos); const tope = (out[0]?.puntos ?? 0) - 0.34, lista = sinRepetir(out.filter((x) => x.puntos >= tope)).slice(0, op.maximo ?? 20);
  if (numero) for (const l of lista.slice(0, 5)) { const b = bases.find((x) => x.zona === l.zona)!; const h = await portal(b, l.id, numero); if (h) { l.portal = h.num; l.punto = h.punto; l.clave += `/${h.num}`; l.puntos += 0.1; } }
  return lista.sort((a, b) => b.puntos - a.puntos);
}
function sinRepetir(l: Lugar[]): Lugar[] { const v = new Set<string>(); return l.filter((x) => { const c = `${normaliza(x.nombre)}|${x.municipio}|${['calle', 'carretera', 'pueblo', 'barrio', 'postal'].includes(x.tipo) ? x.tipo : `${x.punto[0].toFixed(3)},${x.punto[1].toFixed(3)}`}`; if (v.has(c)) return false; v.add(c); return true; }); }

/** Portal exacto o, si no esta, el numero mas cercano de la misma acera. */
export async function portal(b: Base, calle: number, numero: string): Promise<{ num: string; punto: LatLon; exacto: boolean } | null> {
  const t = await b.todas<{ num: string; la: number; lo: number }>('SELECT num,la,lo FROM portales WHERE calle=?', [calle]); if (!t.length) return null;
  const e = t.find((x) => x.num === numero); if (e) return { num: e.num, punto: [e.la, e.lo], exacto: true };
  const n = parseInt(numero, 10); if (!n) return null;
  const c = t.map((x) => ({ x, k: parseInt(x.num, 10) })).filter((x) => x.k && x.k % 2 === n % 2).sort((p, q) => Math.abs(p.k - n) - Math.abs(q.k - n))[0];
  return c && Math.abs(c.k - n) <= 12 ? { num: c.x.num, punto: [c.x.la, c.x.lo], exacto: false } : null;
}
export async function portalesDe(b: Base, calle: number): Promise<{ num: string; punto: LatLon }[]> {
  const t = await b.todas<{ num: string; la: number; lo: number }>('SELECT num,la,lo FROM portales WHERE calle=?', [calle]);
  return t.map((x) => ({ num: x.num, punto: [x.la, x.lo] as LatLon })).sort((p, q) => parseInt(p.num, 10) - parseInt(q.num, 10) || p.num.localeCompare(q.num));
}
/** Lo mas cercano de una categoria: se va abriendo el circulo hasta tener bastantes. */
export async function cercaDe(bases: Base[], tipos: string[], c: LatLon, maximo = 20): Promise<Lugar[]> {
  const lista = conMezcla(tipos).map((t) => `'${t.replace(/\W/g, '')}'`).join(',');
  for (const km of [2, 8, 30, 90]) {
    const g = km / 111, h = g / Math.cos((c[0] * Math.PI) / 180), out: Lugar[] = [];
    for (const b of bases) for (const f of await b.todas<Fila>(`SELECT ${COLS} FROM lugares l WHERE l.k IN (${lista}) AND l.la BETWEEN ? AND ? AND l.lo BETWEEN ? AND ? LIMIT 3000`, [c[0] - g, c[0] + g, c[1] - h, c[1] + h])) {
      f.k = tipoReal(f.k, f.n); if (!tipos.includes(f.k)) continue; const punto: LatLon = [f.la, f.lo]; out.push({ clave: `${b.zona}/${f.id}`, zona: b.zona, id: f.id, nombre: nombreClaro(f.k, f.n), tipo: f.k, municipio: f.mun, direccion: f.dir ?? '', punto, portales: 0, lejos: metros(c, punto), puntos: 1 });
    }
    if (out.length >= Math.min(maximo, 8) || km === 90) return sinRepetir(out.sort((a, b) => a.lejos - b.lejos)).slice(0, maximo);
  }
  return [];
}
// La columna c dice de que es cada tienda y que cocina hace cada restaurante. Los mapas de antes no la traen: ahi solo vale el nombre.
const CON_CLASE = new WeakMap<Base, Promise<boolean>>();
const conClase = (b: Base) => { let p = CON_CLASE.get(b); if (!p) { p = b.todas<{ name: string }>("SELECT name FROM pragma_table_info('lugares') WHERE name='c'").then((x) => x.length > 0).catch(() => false); CON_CLASE.set(b, p); } return p; };
export interface Filtro { tipos: string[]; clases: string[]; nombres: string[]; cadenas?: string[] }
export type ConClase = Lugar & { clase: string[] };
const tieneNombre = (n: string, l: string[]) => { const x = ` ${normaliza(n)} `; return l.some((p) => x.includes(` ${p} `) || x.includes(` ${p}s `) || x.includes(` ${p}es `)); };
/** La cadena va delante: «Decathlon Vitoria» si, «Óptica 2000 El Corte Inglés» no. */
const esCadena = (n: string, l: string[]) => { const x = `${normaliza(n)} `; return l.some((p) => x.startsWith(`${p} `)); };
export { esCadena, tieneNombre };
/** Los sitios de esas clases (o con esas palabras en el rotulo) dentro de una caja: oeste, sur, este, norte. */
export async function enClase(bases: Base[], [o, s, e, n]: [number, number, number, number], f: Filtro): Promise<ConClase[]> {
  const lista = f.tipos.map((t) => `'${t.replace(/\W/g, '')}'`).join(','), out: ConClase[] = [], centro: LatLon = [(s + n) / 2, (o + e) / 2], suelto = (p: string) => `%${p.replace(/[aeioun]/g, '_')}%`;   // las vocales pueden llevar acento
  for (const b of bases) {
    const hay = await conClase(b), cond = [...(hay ? f.clases.map((c) => [`l.c LIKE ? ESCAPE '\\'`, `% ${c.replace(/_/g, '\\_')} %`]) : []), ...[...f.nombres, ...(f.cadenas ?? [])].map((p) => ['l.n LIKE ?', suelto(p)])]; if (!cond.length) continue;
    for (const x of await b.todas<Fila & { c: string | null }>(`SELECT ${COLS}${hay ? ',l.c' : ',NULL AS c'} FROM lugares l WHERE l.k IN (${lista}) AND l.la BETWEEN ? AND ? AND l.lo BETWEEN ? AND ? AND (${cond.map((c) => c[0]).join(' OR ')}) LIMIT 4000`, [s, n, o, e, ...cond.map((c) => c[1]!)])) {
      const clase = (x.c ?? '').split(' ').filter(Boolean); if (!clase.some((c) => f.clases.includes(c)) && !tieneNombre(x.n, f.nombres) && !esCadena(x.n, f.cadenas ?? [])) continue;
      out.push({ clave: `${b.zona}/${x.id}`, zona: b.zona, id: x.id, nombre: x.n, tipo: x.k, municipio: x.mun, direccion: x.dir ?? '', punto: [x.la, x.lo], portales: 0, lejos: metros(centro, [x.la, x.lo]), puntos: 1, clase });
    }
  }
  return sinRepetir(out.sort((a, b) => a.lejos - b.lejos)) as ConClase[];
}
/** Lo mismo alrededor de un punto: se abre el circulo hasta tener donde elegir. */
export async function cercaClase(bases: Base[], c: LatLon, f: Filtro, bastan = 4): Promise<ConClase[]> {
  let l: ConClase[] = []; for (const km of [3, 10, 30, 80]) { const g = km / 111, h = g / Math.cos((c[0] * Math.PI) / 180); l = (await enClase(bases, [c[1] - h, c[0] - g, c[1] + h, c[0] + g], f)).filter((x) => x.lejos <= km * 1000); if (l.length >= bastan) break; } return l;
}
/** Si lo escrito es una categoria («gasolinera»), cual. */
export function categoriaDe(q: string): string[] | null { const n = normaliza(q); return CATEGORIAS.find((c) => c.palabras.some((p) => n === p || n === `${p}s` || n === `${p}es`))?.tipos ?? null; }

/** Los sitios de un trozo de mapa, los mas importantes primero. caja: oeste, sur, este, norte. */
export const EN_MAPA = ['gasolinera', 'carga', 'tienda', 'comida', 'fabrica', 'empresa', 'salud', 'dormir', 'cultura', 'deporte', 'aparcamiento', 'transporte', 'servicio'];
export async function enCaja(bases: Base[], [o, s, e, n]: [number, number, number, number], tipos: string[], op: { maximo?: number; importancia?: number } = {}): Promise<(Lugar & { importancia: number })[]> {
  const lista = (tipos.length ? conMezcla(tipos) : EN_MAPA).map((t) => `'${t.replace(/\W/g, '')}'`).join(','), max = op.maximo ?? 300, out: (Lugar & { importancia: number })[] = [], c: LatLon = [(s + n) / 2, (o + e) / 2];
  for (const b of bases) for (const f of await b.todas<Fila>(`SELECT ${COLS} FROM lugares l WHERE l.k IN (${lista}) AND l.la BETWEEN ? AND ? AND l.lo BETWEEN ? AND ? AND l.r<=? ORDER BY l.r,(l.id*7919)%9973 LIMIT ${max}`, [s, n, o, e, op.importancia ?? 9])) {
    f.k = tipoReal(f.k, f.n); if (tipos.length && !tipos.includes(f.k)) continue;
    out.push({ clave: `${b.zona}/${f.id}`, zona: b.zona, id: f.id, nombre: nombreClaro(f.k, f.n), tipo: f.k, municipio: f.mun, direccion: f.dir ?? '', punto: [f.la, f.lo], portales: 0, lejos: metros(c, [f.la, f.lo]), puntos: 1, importancia: f.r });
  }
  return sinRepetir(out.sort((a, b) => a.importancia - b.importancia)).slice(0, max) as (Lugar & { importancia: number })[];
}
/** Nombre para un punto cualquiera del mapa: el portal mas cercano o, si no hay, el pueblo. */
export async function nombreDe(bases: Base[], p: LatLon): Promise<{ nombre: string; detalle: string }> {
  const g = 0.0011, h = g / Math.cos((p[0] * Math.PI) / 180), k = 0.09; let mejor = { lejos: 110, nombre: 'Punto en el mapa', detalle: '' }, pueblo = { lejos: Infinity, n: '' };
  for (const b of bases) {
    for (const x of await b.todas<{ num: string; n: string; mun: string; la: number; lo: number }>('SELECT p.num,l.n,l.mun,p.la,p.lo FROM portales p JOIN lugares l ON l.id=p.calle WHERE p.la BETWEEN ? AND ? AND p.lo BETWEEN ? AND ?', [p[0] - g, p[0] + g, p[1] - h, p[1] + h])) { const d = metros(p, [x.la, x.lo]); if (d < mejor.lejos) mejor = { lejos: d, nombre: d < 25 ? `${x.n}, ${x.num}` : `Junto a ${x.n}, ${x.num}`, detalle: x.mun }; }
    if (mejor.detalle) continue;
    for (const x of await b.todas<{ n: string; la: number; lo: number }>("SELECT n,la,lo FROM lugares WHERE k IN ('pueblo','barrio') AND r<=4 AND la BETWEEN ? AND ? AND lo BETWEEN ? AND ?", [p[0] - k, p[0] + k, p[1] - k, p[1] + k])) { const d = metros(p, [x.la, x.lo]); if (d < pueblo.lejos) pueblo = { lejos: d, n: x.n }; }
  }
  return { nombre: mejor.nombre, detalle: mejor.detalle || (pueblo.n ? `Cerca de ${pueblo.n}` : 'Marcado en el mapa') };
}
