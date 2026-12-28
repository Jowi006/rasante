import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
export interface Camara { centro: [number, number]; zoom: number; inclinacion?: number; rumbo?: number; margen?: { arriba?: number; abajo?: number; izquierda?: number; derecha?: number }; ms?: number; caja?: [number, number, number, number] }   // centro y caja en [lon, lat]
export interface PropsMapa {
  estilo: StyleSpecification; noche: boolean; camara: Camara; ruta?: GeoJSON.FeatureCollection | null; otras?: GeoJSON.FeatureCollection | null;
  coche?: { lon: number; lat: number; rumbo: number; juego: string } | null; destino?: [number, number] | null; quieto?: boolean; alTocar?: (lon: number, lat: number) => void; alMoverADedo?: () => void;
}
