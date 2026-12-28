import type { LayerSpecification, StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { Dureza } from '../nucleo/tipos';
/** Las curvas dibujadas en el mapa. El mapa conserva sus colores suaves aunque la interfaz los lleve vivos: lo pidio asi. */
const DUREZA: Record<Dureza, string> = { 1: '#e8a09b', 2: '#efb995', 3: '#efd594', 4: '#c3daa6', 5: '#a6d3c8', 6: '#c6cedb' };
// El dibujo del mapa. Cada zona descargada es una fuente; todas usan las mismas capas.
export interface FuenteMapa { id: string; url?: string; tiles?: string[] }
const D = { fondo: '#eef1ee', bosque: '#dbe6d8', parque: '#d8e6d0', monte: '#e4ebdf', campo: '#eeecdf', arena: '#f3ead0', casco: '#e9ebec', poligono: '#e6e7ec', agua: '#bcd4e6', edificio: '#dde2e6', borde: '#ccd4d9', via: '#ffffff', viaMayor: '#fdf6e3', autopista: '#f8e3c4', autopistaBorde: '#dcb98a', pista: '#d5d1c2', tren: '#c3c9ce', letra: '#3c4955', letraSuave: '#6b7986', halo: '#ffffff', ruta: '#8fb1d2', rutaBorde: '#54687b', limite: '#b9b3c6' };
const N: typeof D = { fondo: '#1f2830', bosque: '#24332f', parque: '#263832', monte: '#243139', campo: '#262f35', arena: '#34332d', casco: '#26303a', poligono: '#2a313c', agua: '#1b3346', edificio: '#2f3a44', borde: '#171e24', via: '#4c5965', viaMayor: '#5b6772', autopista: '#75694f', autopistaBorde: '#201d17', pista: '#3f4a52', tren: '#3a444d', letra: '#cfd8df', letraSuave: '#93a1ad', halo: '#1a2229', ruta: '#dfe7ee', rutaBorde: '#11171c', limite: '#4d4a5a' };
const PUNTO: [string, string][] = [['comida', '#efb995'], ['salud', '#e8a09b'], ['tienda', '#bfaedb'], ['cultura', '#8fcabc'], ['dormir', '#bfaedb'], ['gasolinera', '#e6a873'], ['carga', '#e6a873'], ['fabrica', '#9fa9b8'], ['empresa', '#9fa9b8'], ['aparcamiento', '#8fb1d2'], ['deporte', '#8fcabc']];
const an = (...p: number[]) => ['interpolate', ['exponential', 1.6], ['zoom'], ...p] as unknown as number;

/** conduciendo: solo lo que sirve al volante (gasolineras, hospitales, estaciones, supermercados); tiendas y bares se ven con el coche parado. */
export function estiloMapa(fuentes: FuenteMapa[], noche: boolean, letras: string, conduciendo = false, sinSitios = false): StyleSpecification {
  const K = noche ? N : D, capas: LayerSpecification[] = [{ id: 'fondo', type: 'background', paint: { 'background-color': K.fondo } }], R = ['Overpass Regular'], F = ['Overpass SemiBold'];
  const de = (f: (s: string) => LayerSpecification[]) => fuentes.forEach((z) => capas.push(...f(z.id)));
  const c = (v: number[]) => ['in', ['get', 'c'], ['literal', v]] as never, vacio = ['literal', [1, 0]] as unknown as number[]; void vacio;
  de((s) => [
    { id: `verde-${s}`, type: 'fill', source: s, 'source-layer': 'verde', paint: { 'fill-color': ['match', ['get', 'k'], 'bosque', K.bosque, 'parque', K.parque, 'monte', K.monte, 'arena', K.arena, 'casco', K.casco, 'poligono', K.poligono, K.campo] } },
    { id: `agua-${s}`, type: 'fill', source: s, 'source-layer': 'agua', paint: { 'fill-color': K.agua } },
    { id: `rios-${s}`, type: 'line', source: s, 'source-layer': 'rios', layout: { 'line-cap': 'round' }, paint: { 'line-color': K.agua, 'line-width': an(9, 0.6, 14, 2, 18, 8) } },
    { id: `limites-${s}`, type: 'line', source: s, 'source-layer': 'limites', paint: { 'line-color': K.limite, 'line-width': an(5, 0.6, 12, 1.6), 'line-dasharray': [3, 2] } },
    { id: `edificios-${s}`, type: 'fill', source: s, 'source-layer': 'edificios', minzoom: 14.5, paint: { 'fill-color': K.edificio, 'fill-outline-color': K.borde } },
  ]);
  const L = { 'line-cap': 'round', 'line-join': 'round' } as const;
  de((s) => [
    { id: `sendas-${s}`, type: 'line', source: s, 'source-layer': 'vias', minzoom: 14, filter: c([10]), layout: L, paint: { 'line-color': K.pista, 'line-width': an(14, 0.6, 18, 2.4), 'line-dasharray': [2, 2] } },
    { id: `pistas-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([9]), layout: L, paint: { 'line-color': K.pista, 'line-width': an(13, 0.6, 16, 2.4, 19, 9) } },
    { id: `tren-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([12]), paint: { 'line-color': K.tren, 'line-width': an(11, 0.7, 18, 3) } },
    { id: `ferri-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([11]), paint: { 'line-color': K.rutaBorde, 'line-width': 1.2, 'line-dasharray': [4, 3] } },
    { id: `calles-b-${s}`, type: 'line', source: s, 'source-layer': 'vias', minzoom: 12.5, filter: c([6, 7, 8]), layout: L, paint: { 'line-color': K.borde, 'line-width': an(13, ['match', ['get', 'c'], 6, 1.6, 0.8] as never, 16, ['match', ['get', 'c'], 6, 9, 5] as never, 19, ['match', ['get', 'c'], 6, 42, 22] as never) } },
    { id: `medias-b-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([3, 4, 5]), layout: L, paint: { 'line-color': K.borde, 'line-width': an(8, 1, 12, 3.4, 16, 13, 19, 54) } },
    { id: `mayores-b-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([1, 2]), layout: L, paint: { 'line-color': K.autopistaBorde, 'line-width': an(6, 1.4, 12, 5, 16, 16, 19, 60) } },
    { id: `calles-${s}`, type: 'line', source: s, 'source-layer': 'vias', minzoom: 12.5, filter: c([6, 7, 8]), layout: L, paint: { 'line-color': ['match', ['get', 'c'], 8, noche ? '#36424c' : '#f0f1ee', K.via], 'line-width': an(13, ['match', ['get', 'c'], 6, 1, 0.4] as never, 16, ['match', ['get', 'c'], 6, 7.4, 3.8] as never, 19, ['match', ['get', 'c'], 6, 39, 20] as never) } },
    { id: `medias-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([3, 4, 5]), layout: L, paint: { 'line-color': ['match', ['get', 'c'], 3, K.viaMayor, K.via], 'line-width': an(8, 0.6, 12, 2.4, 16, 11, 19, 50) } },
    { id: `mayores-${s}`, type: 'line', source: s, 'source-layer': 'vias', filter: c([1, 2]), layout: L, paint: { 'line-color': K.autopista, 'line-width': an(6, 0.8, 12, 3.6, 16, 13.5, 19, 55) } },
  ]);
  capas.push({ id: 'ancla-ruta', type: 'background', layout: { visibility: 'none' } });
  const T = { 'text-color': K.letra, 'text-halo-color': K.halo, 'text-halo-width': 1.6 }, TS = { ...T, 'text-color': K.letraSuave };
  de((s) => [
    { id: `portales-${s}`, type: 'symbol', source: s, 'source-layer': 'portales', minzoom: 16.4, layout: { 'text-field': ['get', 'n'], 'text-font': R, 'text-size': 12.5, 'text-padding': 3 }, paint: TS },
    ...(sinSitios ? [] : [{ id: `puntos-c-${s}`, type: 'circle', source: s, 'source-layer': 'puntos', minzoom: 14, filter: ['<=', ['get', 'r'], conduciendo ? ['step', ['zoom'], 2, 16, 3] : ['step', ['zoom'], 2, 15, 4, 16.2, 9]] as never, paint: { 'circle-radius': an(14, 3, 18, 6), 'circle-color': ['match', ['get', 'k'], ...PUNTO.flat(), '#a9b4bf'] as never, 'circle-stroke-color': K.halo, 'circle-stroke-width': 1.6 } },
    { id: `puntos-${s}`, type: 'symbol', source: s, 'source-layer': 'puntos', minzoom: 14, filter: ['<=', ['get', 'r'], conduciendo ? ['step', ['zoom'], 2, 16, 3] : ['step', ['zoom'], 2, 15, 4, 16.2, 9]] as never, layout: { 'text-field': ['get', 'n'], 'text-font': R, 'text-size': 13, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.75, 'text-max-width': 9, 'symbol-sort-key': ['get', 'r'], 'text-optional': true }, paint: T }] as LayerSpecification[]),
    { id: `nombres-${s}`, type: 'symbol', source: s, 'source-layer': 'vias', minzoom: 13, filter: ['all', ['has', 'n'], ['<=', ['get', 'c'], 9]] as never, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'n'], 'text-font': R, 'text-size': an(13, 11, 18, 15.5), 'symbol-spacing': 360, 'text-padding': 4 }, paint: T },
    { id: `refs-${s}`, type: 'symbol', source: s, 'source-layer': 'vias', minzoom: 8, filter: ['all', ['has', 'ref'], ['<=', ['get', 'c'], 5]] as never, layout: { 'symbol-placement': 'line', 'text-field': ['get', 'ref'], 'text-font': F, 'text-size': 12, 'symbol-spacing': 420, 'text-rotation-alignment': 'viewport', 'text-pitch-alignment': 'viewport', 'text-padding': 12 }, paint: { ...T, 'text-halo-width': 2.4 } },
    { id: `lugares-${s}`, type: 'symbol', source: s, 'source-layer': 'lugares', filter: ['all', ['!', ['in', ['get', 'k'], ['literal', ['locality', 'isolated_dwelling']]]], ['step', ['zoom'], true, 15.4, ['!', ['in', ['get', 'k'], ['literal', ['city', 'town', 'village']]]]]] as never, layout: { 'text-field': ['get', 'n'], 'text-font': ['match', ['get', 'k'], 'city', ['literal', F], 'town', ['literal', F], ['literal', R]] as never, 'text-size': an(6, ['match', ['get', 'k'], 'city', 15, 'town', 12.5, 11] as never, 14, ['match', ['get', 'k'], 'city', 23, 'town', 19, 'village', 16, 14] as never), 'text-max-width': 8, 'text-padding': 6, 'symbol-sort-key': ['match', ['get', 'k'], 'city', 0, 'town', 1, 'village', 2, 4] as never }, paint: { ...T, 'text-halo-width': 2 } },
  ]);
  return { version: 8, glyphs: letras, sources: Object.fromEntries(fuentes.map((f) => [f.id, { type: 'vector', ...(f.url ? { url: f.url } : { tiles: f.tiles!, minzoom: 5, maxzoom: 14 }), attribution: '© OpenStreetMap' }])) as StyleSpecification['sources'], layers: capas };
}
/** Pintura de la ruta: azul, y cada curva con el color de su dureza. */
/** Ancho del coche en pantalla segun el zoom, como visto desde un dron. De cerca, algo mayor que uno de verdad; de lejos no baja de 14 puntos, para no perderlo.
 *  En la foto, de 240 puntos, el coche visto por detras ocupa 107. ratio: puntos de la foto por cada punto de pantalla (en el movil, 1). */
const ANCHO_COCHE = [12, 14, 16, 19, 19, 40, 22, 150];
/** Lo mismo, en puntos de pantalla, para el coche que se queda quieto mientras se mueve el mapa. */
export function anchoCoche(zoom: number): number { const A = ANCHO_COCHE; if (zoom <= A[0]!) return A[1]!; for (let i = 2; i < A.length; i += 2) if (zoom <= A[i]!) { const a = A[i - 2]!, k = (1.6 ** (zoom - a) - 1) / (1.6 ** (A[i]! - a) - 1); return A[i - 1]! + (A[i + 1]! - A[i - 1]!) * k; } return A[A.length - 1]!; }
/** Los sitios que se pueden tocar en el mapa de inicio. Salen del buscador, asi que estan todos los negocios. */
export function pinturaSitios(noche: boolean) {
  const K = noche ? N : D;
  return { circulo: { 'circle-radius': an(11, 4.5, 15, 6.5, 18, 9), 'circle-color': ['match', ['get', 'k'], ...PUNTO.flat(), '#a9b4bf'] as never, 'circle-stroke-color': K.halo, 'circle-stroke-width': 1.8 },
    letras: { 'text-field': ['get', 'n'], 'text-font': ['Overpass Regular'], 'text-size': 13, 'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': 0.85, 'text-max-width': 9, 'symbol-sort-key': ['get', 'r'], 'text-optional': true } as never,
    tinta: { 'text-color': K.letra, 'text-halo-color': K.halo, 'text-halo-width': 1.6 }, elegido: { 'circle-radius': 11, 'circle-color': noche ? '#edf1f4' : '#26323d', 'circle-stroke-color': '#a9c7e4', 'circle-stroke-width': 5 } };
}
export const tamanoCoche = (ratio: number) => an(...ANCHO_COCHE.map((x, i) => (i % 2 ? (x * ratio) / 107 : x)));
export function pinturaRuta(noche: boolean) {
  const K = noche ? N : D;
  return { borde: { 'line-color': K.rutaBorde, 'line-width': an(7, 3.4, 12, 7, 16, 14, 19, 50) }, otra: { 'line-color': noche ? '#6d7b88' : '#b4c0ca', 'line-width': an(7, 3, 12, 6, 16, 12) },
    linea: { 'line-color': ['match', ['get', 'n'], 1, DUREZA[1], 2, DUREZA[2], 3, DUREZA[3], 4, DUREZA[4], 5, DUREZA[5], 6, DUREZA[6], K.ruta] as never, 'line-width': an(7, 2, 12, 4.6, 16, 10, 19, 42) } };
}
