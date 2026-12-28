import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Camera, GeoJSONSource, Images, Layer, Map as MapaNativo, type CameraRef } from '@maplibre/maplibre-react-native';
import { pinturaRuta, tamanoCoche } from './estiloMapa';
import { fotogramas, FOTOGRAMAS } from '../coches';
import type { PropsMapa } from './Mapa.tipos';
// Mapa del movil, con MapLibre Native. Tiene que verse igual que Mapa.web.tsx, que es el que sale en las fotos de referencia.
const VACIO: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }, L = { 'line-cap': 'round', 'line-join': 'round' } as const;
const punto = (x: [number, number] | null | undefined, i = ''): GeoJSON.FeatureCollection => (x ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { i }, geometry: { type: 'Point', coordinates: x } }] } : VACIO);
export function Mapa(p: PropsMapa) {
  const cam = useRef<CameraRef>(null), [rumbo, ponRumbo] = useState(p.camara.rumbo ?? 0), P = useMemo(() => pinturaRuta(p.noche), [p.noche]), c = p.camara, inicial = useRef(c).current;
  const margen = { top: c.margen?.arriba ?? 0, bottom: c.margen?.abajo ?? 0, left: c.margen?.izquierda ?? 0, right: c.margen?.derecha ?? 0 };
  const mueve = (ms: number) => { if (c.caja) cam.current?.fitBounds(c.caja, { padding: margen, duration: ms, pitch: 0, bearing: 0 }); else cam.current?.easeTo({ center: c.centro, zoom: c.zoom, pitch: c.inclinacion ?? 0, bearing: c.rumbo ?? 0, padding: margen, duration: ms, easing: 'linear' }); if (!c.caja) ponRumbo(c.rumbo ?? 0); };
  useEffect(() => { mueve(c.ms ?? 0); }, [p.camara]);
  const juego = p.coche?.juego, imagenes = useMemo(() => (juego ? Object.fromEntries(fotogramas(juego).map((s, i) => [`${juego}-${i}`, s])) : {}), [juego]);
  const f = p.coche ? Math.round((((p.coche.rumbo - rumbo) % 360) + 360) % 360 / (360 / FOTOGRAMAS)) % FOTOGRAMAS : 0;
  return <MapaNativo style={StyleSheet.absoluteFill} mapStyle={p.estilo} attribution={false} logo={false} compass={false} dragPan={!p.quieto} touchZoom={!p.quieto} touchRotate={!p.quieto} touchPitch={!p.quieto} pointerEvents={p.quieto ? 'none' : 'auto'}
    onDidFinishLoadingMap={() => mueve(0)} onPress={(e) => { const [lon, lat] = e.nativeEvent.lngLat; p.alTocar?.(lon, lat); }} onRegionWillChange={(e) => { if (e.nativeEvent.userInteraction) p.alMoverADedo?.(); }} onRegionIsChanging={(e) => { if (e.nativeEvent.userInteraction) ponRumbo(e.nativeEvent.bearing); }}>
    <Camera ref={cam} initialViewState={{ center: inicial.centro, zoom: inicial.zoom, pitch: inicial.inclinacion ?? 0, bearing: inicial.rumbo ?? 0 }} />
    {juego ? <Images images={imagenes as never} /> : null}
    <GeoJSONSource id="otras" data={p.otras ?? VACIO}><Layer id="r-otras" type="line" beforeId="ancla-ruta" layout={L} paint={P.otra} /></GeoJSONSource>
    <GeoJSONSource id="ruta" data={p.ruta ?? VACIO}><Layer id="r-borde" type="line" beforeId="ancla-ruta" layout={L} paint={P.borde} /><Layer id="r-linea" type="line" beforeId="ancla-ruta" layout={{ 'line-cap': 'butt', 'line-join': 'round' }} paint={P.linea} /></GeoJSONSource>
    <GeoJSONSource id="destino" data={punto(p.destino)}><Layer id="r-destino" type="circle" paint={{ 'circle-radius': 10, 'circle-color': p.noche ? '#edf1f4' : '#26323d', 'circle-stroke-color': '#cfe3c4', 'circle-stroke-width': 5 }} /></GeoJSONSource>
    <GeoJSONSource id="coche" data={p.coche ? punto([p.coche.lon, p.coche.lat], `${juego}-${f}`) : VACIO}><Layer id="r-coche" type="symbol" layout={{ 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', 'icon-size': tamanoCoche(1) }} /></GeoJSONSource>
  </MapaNativo>;
}
