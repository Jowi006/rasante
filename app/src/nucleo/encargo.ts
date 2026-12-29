import { antojoDe, apartaAntojos, devuelveAntojos, DE_TODO, type Antojo, type Clase } from './antojos.ts';
import { busca, categoriaDe, cercaClase, enClase, esCadena, tieneNombre, type ConClase, cercaDe, enCaja, type Base, type Lugar } from './busqueda.ts';
import { metros, proyecta } from './geo.ts';
import type { Combustible } from './precios.ts';
import { calcula, type Motor } from './planifica.ts';
import type { Estilo, Evitar } from './peticion.ts';
import { fonetica, normaliza } from './texto.ts';
import type { LatLon } from './tipos.ts';
// «Quiero ir a Murgia pero antes quiero pasar por la gasolinera y por casa de mi tio»: de la frase al viaje. Todo dentro del movil, con reglas: no es una IA de charlar.
export interface Encargo { destino: string | null; paradas: string[]; evitar: (keyof Evitar)[]; estilo: Estilo | null }

const MINUS = (s: string) => ` ${s.toLowerCase().replace(/[¿?¡!«»"“”]/g, ' ').replace(/\.(?=\s|$)/g, ' , ').replace(/[;:]/g, ' , ').replace(/,/g, ' , ').replace(/\s+/g, ' ').trim()} `;
const SOBRA = /\b(?:oye|hola|rasante|copiloto|por favor|porfa|venga|vale|bueno|mira|a ver|eh|pues|tambi[eé]n|directamente|r[aá]pidamente|un momento|un momentito|un segundo|primero que nada)(?=\s)/g;
const EVITA: [RegExp, keyof Evitar][] = [[/\s(?:y )?(?:sin|evita(?:ndo|r)?|no quiero)(?: pagar| usar| coger| los| las| el)* peajes?(?=\s)/, 'peajes'], [/\s(?:y )?(?:sin|evita(?:ndo|r)?|no quiero)(?: usar| coger| ir por| las| la)* auto(?:pistas?|v[ií]as?)(?=\s)/, 'autopistas'], [/\s(?:y )?(?:sin|evita(?:ndo|r)?|no quiero)(?: usar| coger| los| el)* ferr(?:is?|ys?)(?=\s)/, 'ferris'], [/\s(?:y )?(?:sin|evita(?:ndo|r)?|no quiero)(?: usar| coger| ir por| los| las)* (?:caminos? de |pistas? de |carreteras? de )?tierra(?=\s)/, 'tierra']];
const ESTILO: [RegExp, Estilo][] = [[/\s(?:por|con|y por)?\s*(?:la|una|el|un)? ?(?:ruta|carretera|camino|carreteras)? ?(?:con|de) (?:muchas |m[aá]s )?curvas(?=\s)/, 'curvas'], [/\s(?:por )?(?:la|el) (?:ruta |camino |carretera )?m[aá]s cort[oa](?=\s)/, 'corta'], [/\s(?:por )?(?:la|el) (?:ruta |camino |carretera )?m[aá]s r[aá]pid[oa](?=\s)|\slo m[aá]s r[aá]pido(?: posible)?(?=\s)/, 'rapida']];

// Verbos que dicen a donde se va («d»), por donde se pasa («p») o que toca despues («s»). El orden importa: primero los largos.
const IR = '(?:(?:me )?(?:quiero|quisiera|querr[ií]a|quer[ií]a|necesito|tengo que|tenemos que|hay que|vamos a|voy a|podemos|puedes|me gustar[ií]a|queremos|quieres) )?', A = '(?:a|al|hasta|para|hacia)', POR = '(?:por|en|a|al)';
const PASA = `(?:pasar(?:me|nos)?|pasando|pasa|pasamos|parar(?:me|nos)?|parando|para|paramos|parada|hacer una parada|haciendo una parada|haz una parada|con (?:una )?parada|una parada|entrar|recoger|recogiendo|buscar|dejar|coger|comprar|visitar|ver|tomar|desayunar|acercarme|acercarnos)`;
const VE = `(?:ir(?:me|nos)?|vamos|voy|vete|llevar|ll[eé]vame|ll[eé]vanos|llevarme|llevarnos|gu[ií]ame|llegar|llegando|acabar|acabando|terminar|terminando|volver|vuelve|volvemos|navega|navegar|marcharme|salir|yendo|dirigirme|hazme (?:una|la) ruta|haz (?:una|la) ruta|ponme (?:una|la)? ?ruta|pon (?:una|la)? ?ruta|ruta|camino|pon(?:me)? rumbo|rumbo|viaje)`;
const ANTES = '(?:pero |y |aunque |solo que )*(?:antes(?: de (?:nada|eso|ir|llegar|todo))?|primero|de camino|por el camino|de paso|en el camino|en medio|entre medias)', LUEGO = '(?:y |pero |, )*(?:luego|despu[eé]s|m[aá]s tarde|al final|finalmente|por [uú]ltimo|a continuaci[oó]n|desde ah[ií]|de ah[ií])';
const R = (s: string) => new RegExp(`\\s${s}(?=\\s)`, 'g');
type Papel = 'd' | 'p' | 's' | 'a' | 'j';
const MARCAS: [RegExp, Papel][] = [
  [R(`(?:y |pero )?antes de (?:${IR}${VE} ${A}|que lleguemos a)`), 'd'], [R(`(?:y )?despu[eé]s de ${PASA} ${POR}`), 'p'],
  [R(`${LUEGO} ${IR}${PASA}(?: ${POR})?`), 'p'], [R(`${LUEGO} ${POR.replace('|a|al', '')}`), 'p'], [R(`${LUEGO} ${IR}(?:${VE} )?${A}`), 's'], [R(`${LUEGO}`), 's'],
  [R(`${ANTES} ${IR}(?:${PASA}|${VE})(?: (?:antes|primero|un momento))?(?: ${POR})?`), 'a'], [R(`${ANTES} ${POR}`), 'a'], [R(`${ANTES}`), 'a'],
  [R(`(?:y |pero |, )*${IR}${PASA} (?:antes |primero |tambi[eé]n |de camino )?${POR}`), 'p'], [R(`(?:y |pero |, )*${IR}(?:recoger|buscar|dejar|coger|visitar|ver) a(?= )`), 'p'], [R(`(?:y |pero |, )*${IR}(?:comprar|coger|tomar|desayunar)(?: algo)?(?: en| a)`), 'p'],
  [R(`(?:y |pero |, )*${IR}${VE} ${A}`), 'd'], [R(`y ${POR}`), 'j'], [R('y (?=(?:el|la|los|las|un|una|mi|casa)\\s)'), 'j'], [R('y (?=(?:gasolinera|gasolina|repostar|echar|farmacia|supermercado|trabajo|hospital|comer|cenar|restaurante|parking)\\s)'), 'j'], [R('hasta'), 'd'], [R(', por'), 'j'],
];
const limpia = (s: string) => s.replace(/^[\s,]+|[\s,]+$/g, '').replace(/^(?:y|e|pero|que|es que|a|al|en|por|hasta|para)\s+(?=\S)/, '').replace(/\s+(?:y|pero|que|antes|primero|a|al|de|por|en|luego|despu[eé]s)$/, '').replace(/^[\s,]+|[\s,]+$/g, '');

/** Parte la frase. No mira el mapa: solo dice que trozo es el destino y cuales son paradas. */
export function entiende(frase: string): Encargo {
  let t = MINUS(frase); const evitar: (keyof Evitar)[] = []; let estilo: Estilo | null = null;
  for (const [r, k] of EVITA) if (r.test(t)) { evitar.push(k); t = t.replace(r, ' '); } for (const [r, k] of ESTILO) if (r.test(t)) { estilo ??= k; t = t.replace(r, ' '); }
  t = t.replace(/ desde (?:aqu[ií]|donde estoy|(?:mi )?casa|el trabajo)(?= )/, ' '); t = ` ${t.replace(SOBRA, ' ').replace(/\s+/g, ' ').trim()} `;
  const { t: sin, dichos } = apartaAntojos(t); t = sin.replace(/^ (?:necesito|b[uú]sca(?:me)?|encu[eé]ntra(?:me)?|(?:dime )?d[oó]nde (?:hay|est[aá])) (?=una? |el |la )/, ' llévame a ');
  // las formas de decir «gasolinera» o «comer» sin nombrarlas
  t = t.replace(/ (?:a )?(?:comer|cenar|almorzar)(?: algo)? (?:a|en) (?=(?:la )?casa |mi )/g, ' a ').replace(/ (?:a )?(?:comer|cenar|almorzar)(?: algo)? (?:a|en) (?!un|el |alg)/g, ' a un restaurante en ');
  t = t.replace(/ (?:a )?(?:echar|echando|poner|poniendo|coger|pillar|llenar) (?:de )?(?:el dep[oó]sito(?: de gasolina)?|gasolina|gasoil|di[eé]sel|combustible)(?= )/g, ' por una gasolinera').replace(/ (?:a )?(?:repostar|repostando)(?: gasolina| gasoil)?(?= )/g, ' por una gasolinera').replace(/ (?:a )?(?:cargar|cargando) (?:el coche|la bater[ií]a)(?= )/g, ' por un cargador').replace(/ (?:a )(?:comer|cenar|almorzar)(?: algo)?(?= )/g, ' por un restaurante').replace(/ (?:un sitio|algún sitio|algun sitio|alg[uú]n lado) (?:para|donde) (?:comer|cenar)(?= )/g, ' un restaurante').replace(/ (?:comer|cenar|almorzar)(?: algo)?(?= )/g, ' por un restaurante').replace(/ (?:en|por) por (?=una? )/g, ' por ');
  t = t.replace(/ (quiero|necesito|tengo que|hay que|vamos|voy|parar|paro|para) por (una?) (gasolinera|cargador|restaurante|zzq\d)(?= )/g, ' pasar por $2 $3').replace(/ (antes|primero|luego|despu[eé]s) por (una?) (gasolinera|cargador|restaurante|zzq\d)(?= )/g, ' $1 pasar por $2 $3').replace(/ y por (una?) (gasolinera|cargador|restaurante|zzq\d)(?= )/g, ' y pasar por $1 $2').replace(/ (?:ir|voy|vamos|quiero ir) por (una?) (gasolinera|cargador|restaurante|zzq\d)(?= )/g, ' ir a $1 $2');
  // se busca siempre la marca que empieza antes; a igual sitio, la mas larga
  const trozos: { papel: Papel; texto: string }[] = []; let papel = 'd' as Papel, implicito = true;
  for (let i = 0; ;) {
    let m: { i: number; fin: number; papel: Papel } | null = null;
    for (const [r, p] of MARCAS) { r.lastIndex = i; const x = r.exec(t); if (x && (!m || x.index < m.i || (x.index === m.i && r.lastIndex > m.fin))) m = { i: x.index, fin: r.lastIndex, papel: p }; }
    const texto = limpia(t.slice(i, m ? m.i : undefined)); if (texto) trozos.push({ papel: implicito && trozos.length === 0 ? 'j' : papel, texto }); if (!m) break;
    // una marca detras de otra («pero antes» + «quiero ir a»): manda «antes»
    papel = !texto && (papel as Papel) === 'a' ? 'a' : m.papel; implicito = false; i = m.fin;
  }
  let destino: string | null = null; const paradas: string[] = [], hondo = { p: 'd' as 'd' | 'p' };
  trozos.forEach(({ papel: q, texto }, k) => {
    const esDestino = q === 'd' || (q === 'j' && (k === 0 || hondo.p === 'd')) || (q === 's' && !(destino && hondo.p === 'p'));
    if (!esDestino) { paradas.push(texto); hondo.p = 'p'; return; }
    if (k === 0 && q === 'j' && trozos.slice(1).some((x) => x.papel === 'd')) { paradas.push(texto); hondo.p = 'p'; return; }
    if (destino) paradas.push(destino); destino = texto; hondo.p = 'd';
  });
  if (!destino && paradas.length && trozos.some((x) => x.papel === 's')) destino = paradas.pop()!;
  // «a Vitoria, a la calle Dato 12» es un solo sitio
  const c = destino?.match(/^(.+?)(?: ,)? (?:a|en) (?:la |el )?((?:calle|avenida|plaza|paseo|portal) .+)$/); if (c) destino = `${c[2]}, ${c[1]}`;
  if (!destino && dichos.length && paradas.length) destino = paradas.pop()!;
  return { destino: destino && devuelveAntojos(destino, dichos), paradas: paradas.map((p) => devuelveAntojos(p, dichos)), evitar, estilo };
}
/** Si lo escrito en el buscador es un viaje entero y no un nombre. */
export function esEncargo(t: string): boolean { if (t.trim().split(/\s+/).length < 3) return false; const e = entiende(t); return !!e.destino && (e.paradas.length > 0 || normaliza(e.destino) !== normaliza(t)); }

export interface Guardado { nombre: string; detalle: string; punto: LatLon; tipo: string; propio?: boolean }
export interface Mundo { bases: Base[]; motor: Motor; aqui: LatLon; evitar: Evitar; casa: Guardado | null; trabajo: Guardado | null; favoritos: Guardado[]; recientes: Guardado[]; precio?: (p: LatLon, c: Combustible | 'gasolina' | null) => { euros: number; de: string } | null; cerrado?: (l: Lugar) => boolean }   // cerrado: si se sabe que ahora no abre
/** Un sitio del viaje. falta: lo que hay que preguntar a la persona porque no se sabe donde esta. */
export interface Punto { dicho: string; sitio: Guardado | null; falta?: 'casa' | 'trabajo' | 'guardar' | 'buscar' | 'mapa'; duda?: boolean; nota?: string; otras?: Guardado[] }   // otras: habia mas de uno que valia, para poder cambiar
export interface Plan { destino: Punto | null; paradas: Punto[] }

const DET = /^(?:el|la|los|las|un|una|unos|unas|alguna?|cualquier|mi|mis|nuestra|nuestro|a)\s+/, sinDet = (s: string) => { let x = s; while (DET.test(x)) x = x.replace(DET, ''); return x; };
const HUECAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'mi', 'mis', 'tu', 'casa', 'en', 'a', 'al', 'un', 'una', 'y', 'nuestra', 'nuestro']);
const claves = (s: string) => normaliza(s).split(' ').filter((p) => p && !HUECAS.has(p)).map(fonetica).filter(Boolean);
const MIO = /(?:^|\s)(?:mi|mis|nuestr[oa]s?)\s/, CASA_DE = /^(?:la )?casa (?:de |del )/;
/** Un sitio guardado con ese nombre: «casa de mi tio» encuentra «Tío» y «Casa de mi tío». */
export function guardado(dicho: string, l: Guardado[]): Guardado | null {
  const q = claves(dicho); if (!q.length) return null; const mio = MIO.test(` ${dicho} `) || CASA_DE.test(dicho);
  return l.find((s) => normaliza(s.nombre) === normaliza(dicho)) ?? l.find((s) => { const n = claves(s.nombre); return n.length === q.length && q.every((p) => n.includes(p)); }) ?? (mio ? l.find((s) => { const n = claves(s.nombre); return q.every((p) => n.includes(p)); }) : undefined) ?? null;
}
// Dentro de una categoria, lo que de verdad se ha pedido: una farmacia no es un hospital.
const AFINA: [RegExp, RegExp, string[]?][] = [[/^farmacias?$/, /farmacia|botika/i, ['salud', 'tienda']], [/^(?:hospital|hospitales|urgencias)$/, /^(?!.*(?:veterinari|dental)).*(?:hospital|ospital|urgencias)/i], [/^super(?:mercados?)?$/, /super|mercadona|eroski|\bbm\b|lidl|aldi|\bdia\b|carrefour|alcampo|consum|condis|simply|froiz|gadis|coviran|\bspar\b/i], [/^(?:bar|bares)$/, /\bbar\b|taberna|cervecer/i], [/^(?:cafe|cafeteria)s?$/, /caf[eé]|cafeter/i]];
interface Pedido { tipos: string[]; vale: (l: Lugar) => boolean; resto: string; cerca: boolean }
/** «la gasolinera de Murgia» -> gasolineras + «murgia». */
function pedido(dicho: string): Pedido | null {
  let q = sinDet(dicho), cerca = false; q = q.replace(/\s+(?:que (?:pille|quede|est[eé]|haya|encuentres?)\s.*|m[aá]s (?:cercan[oa]|pr[oó]xim[oa]|barat[oa])|cercan[oa]|(?:que hay )?(?:de|en el) camino|de paso|m[aá]s cerca)$/, (x) => { cerca = /cerca|pr[oó]x/.test(x); return ''; }).replace(/^estaci[oó]n de servicio/, 'gasolinera');
  const n = normaliza(q).split(' '), p = n[0]!, tipos = categoriaDe(p); if (!tipos) return null;
  const resto = q.split(' ').slice(1).join(' ').replace(/^(?:que hay )?(?:de la|de los|de|del|en la|en el|en|que est[aá] en)\s+/, ''), a = AFINA.find(([r]) => r.test(p));
  return { tipos: a?.[2] ?? tipos, vale: (l) => !a || a[1].test(l.nombre), resto, cerca };
}
const deLugar = (l: Lugar, detalle: (l: Lugar) => string): Guardado => ({ nombre: l.portal ? `${l.nombre}, ${l.portal}` : l.nombre, detalle: detalle(l), punto: l.punto, tipo: l.tipo });
/** Cuantas palabras de lo dicho estan de verdad en el sitio encontrado. */
function cubre(dicho: string, l: Lugar): boolean { const q = claves(dicho).filter((p) => p !== 'kaye' && !/^\d+[a-z]?$/.test(p)); return l.puntos > 0.72 && q.length > 0; }
const TOTAL = (dicho: string, l: Lugar) => { const n = claves(`${l.nombre} ${l.municipio} ${l.direccion}`); return claves(dicho).every((p) => /^\d/.test(p) || n.some((x) => x.startsWith(p) || p.startsWith(x) && x.length > 3)); };

/** Los sitios de esos tipos a menos de `margen` metros del camino. */
async function junto(bases: Base[], p: Pedido, linea: LatLon[], acum: number[], margen: number): Promise<{ l: Lugar; lejos: number; d: number }[]> {
  const o = new Map<string, { l: Lugar; lejos: number; d: number }>(), g = margen / 111000, total = acum[acum.length - 1]!;
  for (let i = 0, j = 0; i < linea.length - 1; i = j) {
    const c: [number, number, number, number] = [180, 90, -180, -90]; for (j = i; j < linea.length && (j === i || acum[j - 1]! - acum[i]! < 6000); j++) { const [la, lo] = linea[j]!; c[0] = Math.min(c[0], lo); c[1] = Math.min(c[1], la); c[2] = Math.max(c[2], lo); c[3] = Math.max(c[3], la); } j = Math.max(i + 1, j - 1);
    const h = g / Math.cos((c[1] * Math.PI) / 180); for (const l of await enCaja(bases, [c[0] - h, c[1] - g, c[2] + h, c[3] + g], p.tipos, { maximo: 250 })) { if (o.has(l.clave) || !p.vale(l)) continue; const x = proyecta(linea, acum, l.punto, 0, total); if (x.lejos <= margen) o.set(l.clave, { l, lejos: x.lejos, d: x.d }); }
  }
  return [...o.values()].sort((a, b) => a.lejos - b.lejos);
}
/** El que menos entretiene, medido con rutas de verdad (hay gasolineras al otro lado de la autovia). */
async function dePaso(m: Mundo, p: Pedido, de: LatLon, a: LatLon): Promise<Lugar | null> {
  const r = (await calcula(m.motor, [de, a], 'rapida', m.evitar))[0]!, c: Lugar[] = [];
  for (const margen of [600, 2500, 8000]) { for (const x of await junto(m.bases, p, r.puntos, r.acum, margen)) if (c.length < 4 && !m.cerrado?.(x.l) && !c.some((y) => y.clave === x.l.clave || metros(y.punto, x.l.punto) < 120)) c.push(x.l); if (c.length >= 2) break; }
  let mejor: Lugar | null = null, t = Infinity; for (const l of c) { try { const s = (await calcula(m.motor, [de, l.punto, a], 'rapida', m.evitar))[0]!.segundos; if (s < t - 20) { t = s; mejor = l; } } catch { /* a ese no se llega */ } } return mejor;
}
async function cercano(m: Mundo, p: Pedido, c: LatLon): Promise<Lugar | null> { const l = (await cercaDe(m.bases, p.tipos, c, 200)).filter(p.vale); return l.find((x) => !m.cerrado?.(x)) ?? l[0] ?? null; }

/** Ciudades que se piden por su nombre a secas. Si no estan en los mapas se dice, en vez de llevar a «Almacenes Barcelona». */
const CIUDADES = new Set('a coruna|coruna|albacete|alicante|almeria|avila|badajoz|barcelona|bilbao|bilbo|burgos|caceres|cadiz|castellon|ceuta|ciudad real|cordoba|cuenca|donostia|san sebastian|gijon|girona|gerona|granada|guadalajara|huelva|huesca|iruna|jaen|las palmas|leon|lleida|lerida|logrono|lugo|madrid|malaga|melilla|murcia|orense|ourense|oviedo|palencia|palma|pamplona|pontevedra|salamanca|santander|santiago|segovia|sevilla|soria|tarragona|tenerife|teruel|toledo|valencia|valladolid|vigo|vitoria|vitoria gasteiz|gasteiz|zamora|zaragoza|benidorm|marbella|cartagena|irun|eibar'.split('|'));
/** Lo encontrado puede ser otra cosa: se ensena y se pregunta antes de salir. */
function dudoso(q: string, l: Lugar): boolean { if (!TOTAL(q, l)) return true; if (['pueblo', 'calle', 'carretera', 'barrio', 'postal'].includes(l.tipo)) return false; const p = claves(q), n = claves(l.nombre), otras = n.filter((x) => !p.some((y) => x.startsWith(y))); return otras.length > 3 || (p.length === 1 && otras.length > 0 && !n[0]!.startsWith(p[0]!)); }
type Suelto = { fijo: Punto } | { pedido: Pedido; dicho: string } | { antojo: Antojo; dicho: string };
// Un litro barato lejos sale caro: se cuenta un deposito de 40 litros y lo que cuesta ir y volver.
const DEPOSITO = 40, KM = 0.12, VUELTA = 2.6, dist = (m: number) => (m < 950 ? `${Math.max(1, Math.round(m / 50)) * 50} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0).replace('.', ',')} km`), centimos = (n: number) => `${n.toFixed(3).replace('.', ',')} €`;
type Opcion = { l: Lugar; lejos: number; puntos: number; euros?: number; de?: string };
const NO_COMER = ['bakery', 'candy_store', 'ice_cream_shop', 'ice_cream', 'winery', 'coffee_roastery', 'dessert_shop', 'chocolatier', 'delicatessen', 'cocktail_bar', 'lounge', 'food_and_drink'], RESTAURANTE = ['restaurant', 'spanish_restaurant', 'basque_restaurant', 'italian_restaurant', 'mediterranean_restaurant', 'european_restaurant', 'steakhouse', 'seafood_restaurant', 'pizza_restaurant', 'burger_restaurant', 'chinese_restaurant', 'bar_and_grill_restaurant', 'barbecue_restaurant', 'gastropub', 'diner', 'buffet_restaurant', 'tapas_bar'];
/** Lo que mejor encaja con lo pedido: cerca de un punto o, si hay camino, sin salirse mucho de el. */
async function antoja(m: Mundo, a: Antojo, dicho: string, de: LatLon, hacia: LatLon | undefined, detalle: (l: Lugar) => string): Promise<Punto> {
  let linea: LatLon[] | null = null, acum: number[] = []; if (hacia) try { const r = (await calcula(m.motor, [de, hacia], 'rapida', m.evitar))[0]!; linea = r.puntos; acum = r.acum; } catch { /* sin camino se mira alrededor */ }
  const desvio = (l: Lugar) => (linea ? proyecta(linea, acum, l.punto, 0, acum[acum.length - 1]!).lejos : metros(de, l.punto));
  /** Por el camino, en trozos; si ahi no hay nada, alrededor. */
  const trae = async <X extends Lugar>(caja: (c: [number, number, number, number]) => Promise<X[]>, cerca: () => Promise<X[]>, margenes: number[], bastan = 1): Promise<{ l: X; lejos: number }[]> => {
    if (linea) for (const margen of margenes) {
      const o = new Map<string, { l: X; lejos: number }>(), g = margen / 111000;
      for (let i = 0, j = 0; i < linea.length - 1; i = j) { const c: [number, number, number, number] = [180, 90, -180, -90]; for (j = i; j < linea.length && (j === i || acum[j - 1]! - acum[i]! < 15000); j++) { const [la, lo] = linea[j]!; c[0] = Math.min(c[0], lo); c[1] = Math.min(c[1], la); c[2] = Math.max(c[2], lo); c[3] = Math.max(c[3], la); } j = Math.max(i + 1, j - 1); const h = g / Math.cos((c[1] * Math.PI) / 180); for (const l of await caja([c[0] - h, c[1] - g, c[2] + h, c[3] + g])) if (!o.has(l.clave)) { const x = desvio(l); if (x <= margen) o.set(l.clave, { l, lejos: x }); } }
      if (o.size >= bastan) return [...o.values()];
    }
    linea = null; return (await cerca()).map((l) => ({ l, lejos: metros(de, l.punto) }));
  };
  let ops: Opcion[] = [], nota = '';
  if (a.que === 'gasolina') {
    const alrededor = (km: number) => { const g = km / 111, h = g / Math.cos((de[0] * Math.PI) / 180); return enCaja(m.bases, [de[1] - h, de[0] - g, de[1] + h, de[0] + g], ['gasolinera'], { maximo: 400 }); }, con = (l: { l: Lugar; lejos: number }[]): Opcion[] => l.filter((x) => !m.cerrado?.(x.l)).flatMap((x) => { const p = m.precio?.(x.l.punto, a.combustible); return p ? [{ ...x, ...p, puntos: p.euros * DEPOSITO + (x.lejos / 1000) * VUELTA * KM }] : []; });
    const l = await trae((c) => enCaja(m.bases, c, ['gasolinera'], { maximo: 400 }), () => alrededor(15), [5000]); ops = con(l); if (ops.length < 2 && !linea) ops = con((await alrededor(45)).map((x) => ({ l: x, lejos: metros(de, x.punto) })));
    if (!ops.length) { ops = l.filter((x) => !m.cerrado?.(x.l)).map((x) => ({ ...x, puntos: x.lejos })); nota = 'No tengo los precios de hoy. Esta es la que mejor pilla.'; }
    ops.sort((x, y) => x.puntos - y.puntos); const mejor = ops[0]; if (!mejor) return { dicho, sitio: null, falta: 'buscar' };
    const menos = ops.filter((x) => x.euros && mejor.euros && x.euros < mejor.euros - 0.0005 && x.lejos > mejor.lejos).sort((x, y) => x.euros! - y.euros!).slice(0, 2), s = (x: Opcion): Guardado => ({ ...deLugar(x.l, detalle), detalle: `${x.euros ? `${x.de} a ${centimos(x.euros)}, a` : 'A'} ${dist(x.lejos)}${linea ? ' del camino' : ''}. ${x.l.direccion || x.l.municipio}` });
    return { dicho, sitio: s(mejor), ...(menos.length ? { nota: 'Más lejos la hay más barata, pero lo que ahorras se va en el viaje.', otras: menos.map(s) } : nota ? { nota, otras: [] } : {}) };
  }
  const comer = a.que === 'comer', c: Clase = a.clase ?? (comer ? { nombre: '', palabras: [], clases: RESTAURANTE, nombres: ['restaurante', 'asador', 'meson', 'jatetxea', 'casa de comidas'] } : DE_TODO), f = { tipos: c.tipos ?? [comer ? 'comida' : 'tienda'], clases: [...c.clases, ...(c.quiza ?? [])], nombres: c.nombres ?? [], cadenas: c.seguro };
  // las cadenas que casi seguro lo tienen valen un rodeo; las que solo quiza, tienen que estar mucho mas cerca
  const peso = (l: ConClase) => (esCadena(l.nombre, c.seguro ?? []) ? 0.35 : l.clase.some((x) => c.clases.includes(x)) ? 1 : tieneNombre(l.nombre, c.nombres ?? []) ? 1.2 : 3);
  ops = (await trae((k) => enClase(m.bases, k, f), () => cercaClase(m.bases, de, f), [2500, 8000], 2)).filter((x) => !comer || c.nombre === 'helados' || c.nombre === 'desayunos' || !x.l.clase.length || !x.l.clase.every((k) => NO_COMER.includes(k))).map((x) => ({ ...x, puntos: (x.lejos + 700) * peso(x.l) })).sort((x, y) => x.puntos - y.puntos);
  if (!ops.length) return { dicho, sitio: null, falta: 'buscar' };
  const distintas: Opcion[] = []; for (const x of ops) if (distintas.length < 4 && !distintas.some((y) => normaliza(y.l.nombre) === normaliza(x.l.nombre) || (esCadena(y.l.nombre, c.seguro ?? []) && claves(y.l.nombre)[0] === claves(x.l.nombre)[0]) || (metros(y.l.punto, x.l.punto) < 120 && claves(y.l.nombre).some((p) => claves(x.l.nombre).includes(p))))) distintas.push(x);
  const s = (x: Opcion): Guardado => ({ ...deLugar(x.l, detalle), detalle: `A ${dist(x.lejos)}${linea ? ' del camino' : ''}. ${x.l.direccion || x.l.municipio}` });
  nota = a.que === 'comer' ? (a.pega ? `Los mapas no traen ${a.pega === 'barato' ? 'precios' : 'opiniones'}: te enseño ${a.clase ? `los de ${c.nombre}` : 'los'} que mejor pillan.` : a.clase ? `Por el tipo de cocina: ${c.nombre}.` : '') : a.clase ? `Busco «${a.cosa}» en ${c.nombre}. No puedo saber si les queda ni si está abierto.` : `No sé qué tienda vende «${a.cosa}». Aquí suele haber de todo.`;
  return { dicho, sitio: s(distintas[0]!), nota, otras: distintas.slice(1).map(s) };
}
async function sueltos(m: Mundo, dicho: string, detalle: (l: Lugar) => string): Promise<Suelto[]> {
  const q = sinDet(dicho), n = normaliza(q), uno = (x: Punto): Suelto[] => [{ fijo: x }], a = antojoDe(dicho);
  if (a && !a.donde) return [{ antojo: a, dicho }];
  if (a) {
    // «... en Murgia»: alrededor de ese sitio. «comprar leche en el Eroski»: alli mismo.
    const donde = a.donde, pueblo = (await busca(m.bases, sinDet(donde), m.aqui, { tipos: ['pueblo', 'barrio'], maximo: 3 })).find((l) => TOTAL(sinDet(donde), l)); if (pueblo) return uno(await antoja(m, a, dicho, pueblo.punto, undefined, detalle));
    const x = await resuelve(m, { destino: donde, paradas: [], evitar: [], estilo: null }, detalle), s = x.destino?.sitio; if (a.que === 'comprar' && s && ['tienda', 'gasolinera', 'salud', 'empresa'].includes(s.tipo)) return uno(x.destino!); return uno(s ? await antoja(m, a, dicho, s.punto, undefined, detalle) : { dicho: donde, sitio: null, falta: x.destino?.falta ?? 'buscar' });
  }
  if (/^(?:casa|mi casa|casa mia|nuestra casa)$/.test(n)) return uno({ dicho, sitio: m.casa, ...(m.casa ? {} : { falta: 'casa' as const }) });
  if (/^(?:trabajo|curro|oficina|mi trabajo|la oficina|trabajar)$/.test(n)) return uno({ dicho, sitio: m.trabajo, ...(m.trabajo ? {} : { falta: 'trabajo' as const }) });
  const g = guardado(dicho, m.favoritos) ?? guardado(dicho, m.recientes); if (g) return uno({ dicho, sitio: g });
  const partes = dicho.split(/\s+,\s+|\s+y\s+/).map(limpia).filter(Boolean), varias = partes.length > 1;
  if (varias && partes.some((p) => pedido(p) || guardado(p, m.favoritos) || MIO.test(` ${p} `))) return (await Promise.all(partes.map((p) => sueltos(m, p, detalle)))).flat();
  if (MIO.test(` ${dicho} `) || CASA_DE.test(dicho) && !/cultura|juntas|rural|consistorial|cord[oó]n/.test(dicho)) return uno({ dicho, sitio: null, falta: 'guardar' });
  const p = pedido(dicho);
  if (p && !p.resto) return [{ pedido: p, dicho }];
  if (p) {
    // «gasolinera de Murgia», «restaurante El Portalon», «gasolinera Repsol»
    const pueblo = (await busca(m.bases, p.resto, m.aqui, { tipos: ['pueblo', 'barrio'], maximo: 3 })).find((l) => TOTAL(p.resto, l)); if (pueblo) { const l = await cercano(m, p, pueblo.punto); if (l && metros(l.punto, pueblo.punto) < 12000) return uno({ dicho, sitio: deLugar(l, detalle) }); }
    const marca = claves(p.resto), v = p.vale, conMarca: Pedido = { ...p, resto: '', vale: (l) => v(l) && marca.every((x) => claves(l.nombre).some((y) => y.startsWith(x))) }; if (await cercano(m, conMarca, m.aqui)) return [{ pedido: conMarca, dicho }];
  }
  const pueblo = (await busca(m.bases, q, m.aqui, { tipos: ['pueblo'], maximo: 1 }))[0]; if (pueblo && pueblo.puntos > 1.02) return uno({ dicho, sitio: deLugar(pueblo, detalle) });
  if (CIUDADES.has(n)) return uno({ dicho, sitio: null, falta: 'mapa' });
  const r = await busca(m.bases, q.replace(/\s+,\s+/g, ', '), m.aqui, { maximo: 5 }), l = r.find((x) => TOTAL(q, x)) ?? r[0];
  if (varias && !(l && TOTAL(q, l))) return (await Promise.all(partes.map((x) => sueltos(m, x, detalle)))).flat();
  return uno(l && cubre(q, l) ? { dicho, sitio: deLugar(l, detalle), ...(dudoso(q, l) ? { duda: true } : {}) } : { dicho, sitio: null, falta: 'buscar' });
}

/** Pone cada trozo en el mapa. Las paradas van en el orden en que se han dicho. */
export async function resuelve(m: Mundo, e: Encargo, detalle: (l: Lugar) => string): Promise<Plan> {
  const s: Suelto[] = []; for (const x of e.paradas) s.push(...(await sueltos(m, x, detalle))); if (e.destino) s.push(...(await sueltos(m, e.destino, detalle)));
  const o: Punto[] = []; let de = m.aqui;
  for (let k = 0; k < s.length; k++) {
    const x = s[k]!; if ('fijo' in x) { o.push(x.fijo); if (x.fijo.sitio) de = x.fijo.sitio.punto; continue; }
    const sig = s.slice(k + 1).find((y): y is { fijo: Punto } => 'fijo' in y && !!y.fijo.sitio)?.fijo.sitio; if ('antojo' in x) { const y = await antoja(m, x.antojo, x.dicho, de, sig?.punto, detalle); o.push(y); if (y.sitio) de = y.sitio.punto; continue; }
    const l = sig && !x.pedido.cerca ? (await dePaso(m, x.pedido, de, sig.punto).catch(() => null)) ?? (await cercano(m, x.pedido, de)) : await cercano(m, x.pedido, de);
    o.push(l ? { dicho: x.dicho, sitio: deLugar(l, detalle) } : { dicho: x.dicho, sitio: null, falta: 'buscar' }); if (l) de = l.punto;
  }
  const destino = e.destino ? o.pop() ?? null : null; return { destino, paradas: o };
}
/** «casa de mi tío» -> «Casa de mi tío», para guardarlo con el nombre que usa la persona. */
export const titulo = (s: string) => { const x = s.replace(/^(?:la|el)\s+(?=casa|mi )/, ''); return x.charAt(0).toUpperCase() + x.slice(1); };
