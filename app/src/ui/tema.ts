import { createContext, useContext } from 'react';
import type { Dureza } from '../nucleo/tipos';
// Todos los colores y tamanos de la interfaz viven aqui.
export const DIA = {
  noche: false, tinta: '#26323d', medio: '#5d6b78', linea: '#dfe4e8', papel: '#ffffff', fondo: '#f4f6f7', suave: '#e7ebee', azul: '#a9c7e4', sobreAzul: '#1f2d3a', bruma: '#dce7f1', salvia: '#dfeade', apagado: '#e3e8ec',
  desvio: '#a9c7e4', desvioTinta: '#1f2d3a', desvioMedio: '#34495c', desvioLinea: '#8fb1d2', meta: '#cfe3c4', metaMedio: '#43543a', aviso: '#f6e9c6', marca: '#26323d',
  ritmoBien: '#cfe5c0', ritmoJusto: '#f7cf9f', ritmoPasado: '#eda49e', ritmoTinta: '#26323d', ritmoMedio: '#46525d', vientoBien: '#7fb267', vientoJusto: '#e2903a', vientoPasado: '#cf4f47', vientoNada: '#8497a8',
};
export type Tema = typeof DIA;
export const NOCHE: Tema = {
  noche: true, tinta: '#edf1f4', medio: '#a5b2bd', linea: '#4b5965', papel: '#34414c', fondo: '#1f2830', suave: '#2a343d', azul: '#a9c7e4', sobreAzul: '#1f2d3a', bruma: '#3b4c5c', salvia: '#3d4d43', apagado: '#46535f',
  desvio: '#8fb1d2', desvioTinta: '#16212b', desvioMedio: '#2a3c4d', desvioLinea: '#7797b7', meta: '#a9c59b', metaMedio: '#2f3d28', aviso: '#5c5238', marca: '#a9c7e4',
  ritmoBien: '#93b886', ritmoJusto: '#dca467', ritmoPasado: '#d57f78', ritmoTinta: '#16212b', ritmoMedio: '#2c3740', vientoBien: '#a9d694', vientoJusto: '#f2b06a', vientoPasado: '#ee8880', vientoNada: '#b9c7d3',
};
/** Colores de las curvas, del 1 (muy cerrada) al 6 (casi recta). Siempre con el dibujo en tinta oscura encima. */
export const DUREZA: Record<Dureza, string> = { 1: '#e8a09b', 2: '#efb995', 3: '#efd594', 4: '#c3daa6', 5: '#a6d3c8', 6: '#c6cedb' };
export const SOBRE = '#26323d';
export const SALIDA = { rojo: '#e8a09b', luzRoja: '#cc4c46', verde: '#c3daa6', luzVerde: '#5b9a4b', tintaRojo: '#3b1d1c', tintaVerde: '#22341b', botonRojo: '#f3c9c6', botonVerde: '#dcebcb' };
export const LETRA = { normal: 'Overpass_400Regular', media: 'Overpass_500Medium', fuerte: 'Overpass_600SemiBold', gruesa: 'Overpass_700Bold' };
export const CTema = createContext<Tema>(DIA);
export const useTema = () => useContext(CTema);
export const COLORES_COCHE: [string, string][] = [['azul', '#a9c7e4'], ['verde', '#c3daa6'], ['coral', '#e8a09b'], ['arena', '#efd594'], ['blanco', '#eef1f3'], ['grafito', '#4a5663']];
export const TIPOS: Record<string, { icono: string; dia: string; noche: string; nombre: string }> = {
  calle: { icono: 'calle', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Calle' }, carretera: { icono: 'calle', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Carretera' }, portal: { icono: 'portal', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Portal' }, plaza: { icono: 'calle', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Plaza' },
  pueblo: { icono: 'meta', dia: '#dfeade', noche: '#3d4d43', nombre: 'Población' }, barrio: { icono: 'meta', dia: '#dfeade', noche: '#3d4d43', nombre: 'Lugar' }, postal: { icono: 'meta', dia: '#dfeade', noche: '#3d4d43', nombre: 'Código postal' },
  gasolinera: { icono: 'gas', dia: '#f6e2d2', noche: '#5b4a3c', nombre: 'Gasolinera' }, carga: { icono: 'gas', dia: '#f6e2d2', noche: '#5b4a3c', nombre: 'Punto de carga' }, comida: { icono: 'comida', dia: '#f8ecc9', noche: '#585037', nombre: 'Comer y beber' },
  tienda: { icono: 'tienda', dia: '#e6dff0', noche: '#4c4559', nombre: 'Tienda' }, fabrica: { icono: 'fabrica', dia: '#e1e6ec', noche: '#46515c', nombre: 'Fábrica' }, empresa: { icono: 'curro', dia: '#e1e6ec', noche: '#46515c', nombre: 'Empresa' },
  salud: { icono: 'salud', dia: '#f5dad8', noche: '#5a4443', nombre: 'Salud' }, aparcamiento: { icono: 'parking', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Aparcamiento' }, dormir: { icono: 'cama', dia: '#e6dff0', noche: '#4c4559', nombre: 'Alojamiento' },
  cultura: { icono: 'estrella', dia: '#dbece7', noche: '#3c4f4a', nombre: 'Cultura' }, deporte: { icono: 'estrella', dia: '#dbece7', noche: '#3c4f4a', nombre: 'Deporte' }, monte: { icono: 'monte', dia: '#dfeade', noche: '#3d4d43', nombre: 'Monte' }, transporte: { icono: 'meta', dia: '#dce7f1', noche: '#3b4c5c', nombre: 'Transporte' }, servicio: { icono: 'meta', dia: '#e1e6ec', noche: '#46515c', nombre: 'Servicio' },
};
