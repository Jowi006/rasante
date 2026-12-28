import { createContext, useContext } from 'react';
import type { Dureza } from '../nucleo/tipos';
// Todos los colores y tamanos de la interfaz viven aqui.
// Decoracion de coche de rally: negro, blanco y rojo, con azul, naranja y amarillo vivos. Nada de pastel (lo pidio el 28/12/2026).
export const MARCA = { negro: '#0e1116', blanco: '#ffffff', rojo: '#f0142f', naranja: '#ff6b00', amarillo: '#ffc800', azul: '#0a4fe0' };
/** Tinta que se lee encima de un color: negra o blanca, la que mas contraste. */
export function sobre(h: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number], l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return l > 0.235 ? MARCA.negro : MARCA.blanco;
}
export const DIA = {
  noche: false, tinta: '#0e1116', medio: '#4c5562', linea: '#d3d7dd', papel: '#ffffff', fondo: '#f1f2f4', suave: '#dfe2e7', accion: '#e2001f', sobreAccion: '#ffffff', casa: '#0a4fe0', trabajo: '#ffc800', apagado: '#dcdfe5', elegido: '#0e1116',
  desvio: '#0a4fe0', desvioTinta: '#ffffff', desvioMedio: '#d6e2ff', desvioLinea: '#5a8bf5', desvioFicha: '#ffffff', meta: '#0b7a3b', metaMedio: '#d3f5e0', aviso: '#ffc800',
  ritmoBien: '#18b04e', ritmoJusto: '#ff8a00', ritmoPasado: '#e2001f', vientoBien: '#0d9a40', vientoJusto: '#ff7a00', vientoPasado: '#e2001f', vientoNada: '#0a4fe0', peligro: '#e2001f',
};
export type Tema = typeof DIA;
export const NOCHE: Tema = {
  noche: true, tinta: '#ffffff', medio: '#aab3c0', linea: '#343b47', papel: '#1b1f27', fondo: '#0b0d11', suave: '#14181f', accion: '#ea0f2c', sobreAccion: '#ffffff', casa: '#1f5fee', trabajo: '#ffc800', apagado: '#2c323d', elegido: '#ffffff',
  desvio: '#1f5fee', desvioTinta: '#ffffff', desvioMedio: '#ffffff', desvioLinea: '#7ba3ff', desvioFicha: '#ffffff', meta: '#0b7a3b', metaMedio: '#d3f5e0', aviso: '#ffc800',
  ritmoBien: '#18a34a', ritmoJusto: '#ff8a00', ritmoPasado: '#e2001f', vientoBien: '#2ee06f', vientoJusto: '#ff9a2e', vientoPasado: '#ff3b52', vientoNada: '#5b93ff', peligro: '#ff4a5e',
};
/** Colores de las curvas, del 1 (muy cerrada) al 6 (casi recta). El dibujo de encima, con `sobre`. */
export const DUREZA: Record<Dureza, string> = { 1: '#e2001f', 2: '#ff6b00', 3: '#ffc800', 4: '#5cc31c', 5: '#00b3a4', 6: '#8e9aab' };
export const SALIDA = { rojo: '#0e1116', luzRoja: '#ff1836', verde: '#0b7a3b', luzVerde: '#3dff85', tintaRojo: '#ffffff', tintaVerde: '#ffffff', botonRojo: '#2c323d', botonVerde: '#085c2c' };
export const LETRA = { normal: 'Overpass_500Medium', media: 'Overpass_600SemiBold', fuerte: 'Overpass_700Bold', gruesa: 'Overpass_700Bold' };
export const CTema = createContext<Tema>(DIA);
export const useTema = () => useContext(CTema);
export const COLORES_COCHE: [string, string][] = [['rojo', '#e2001f'], ['azul', '#0a4fe0'], ['naranja', '#ff6b00'], ['amarillo', '#ffc800'], ['blanco', '#f4f6f8'], ['grafito', '#2b313b']];
export const TIPOS: Record<string, { icono: string; dia: string; noche: string; nombre: string }> = {
  calle: { icono: 'calle', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Calle' }, carretera: { icono: 'calle', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Carretera' }, portal: { icono: 'portal', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Portal' }, plaza: { icono: 'calle', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Plaza' },
  pueblo: { icono: 'meta', dia: '#0b7a3b', noche: '#0b7a3b', nombre: 'Población' }, barrio: { icono: 'meta', dia: '#0b7a3b', noche: '#0b7a3b', nombre: 'Lugar' }, postal: { icono: 'meta', dia: '#0b7a3b', noche: '#0b7a3b', nombre: 'Código postal' },
  gasolinera: { icono: 'gas', dia: '#ff6b00', noche: '#ff6b00', nombre: 'Gasolinera' }, carga: { icono: 'gas', dia: '#ff6b00', noche: '#ff6b00', nombre: 'Punto de carga' }, comida: { icono: 'comida', dia: '#ffc800', noche: '#ffc800', nombre: 'Comer y beber' },
  tienda: { icono: 'tienda', dia: '#7a2bf0', noche: '#7a2bf0', nombre: 'Tienda' }, fabrica: { icono: 'fabrica', dia: '#3b4554', noche: '#566276', nombre: 'Fábrica' }, empresa: { icono: 'curro', dia: '#3b4554', noche: '#566276', nombre: 'Empresa' },
  salud: { icono: 'salud', dia: '#e2001f', noche: '#e2001f', nombre: 'Salud' }, aparcamiento: { icono: 'parking', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Aparcamiento' }, dormir: { icono: 'cama', dia: '#7a2bf0', noche: '#7a2bf0', nombre: 'Alojamiento' },
  cultura: { icono: 'estrella', dia: '#00a596', noche: '#00a596', nombre: 'Cultura' }, deporte: { icono: 'estrella', dia: '#00a596', noche: '#00a596', nombre: 'Deporte' }, monte: { icono: 'monte', dia: '#0b7a3b', noche: '#0b7a3b', nombre: 'Monte' }, transporte: { icono: 'meta', dia: '#0a4fe0', noche: '#0a4fe0', nombre: 'Transporte' }, servicio: { icono: 'meta', dia: '#3b4554', noche: '#566276', nombre: 'Servicio' },
};
