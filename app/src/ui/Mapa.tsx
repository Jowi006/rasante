import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { Camera, GeoJSONSource, Images, Layer, Map as MapaNativo, type CameraRef } from '@maplibre/maplibre-react-native';
import { pinturaRuta, pinturaSitios, tamanoCoche } from './estiloMapa';
import { fotogramas, FOTOGRAMAS } from '../coches';
import type { PropsMapa, Vista } from './Mapa.tipos';
// Mapa del movil, con MapLibre Native. Tiene que verse igual que Mapa.web.tsx, que es el que sale en las fotos de referencia.
const VACIO: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }, L = { 'line-cap': 'round', 'line-join': 'round' } as const;
const punto = (x: [number, number] | null | undefined, i = ''): GeoJSON.FeatureCollection => (x ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { i }, geometry: { type: 'Point', coordinates: x } }] } : VACIO);
/** Los dibujos grandes solo se mandan al mapa cuando cambian: con el viaje en marcha la pantalla se redibuja cada segundo. */
const Lineas = React.memo(function Lineas({ ruta, otras, noche }: { ruta: PropsMapa['ruta']; otras: PropsMapa['otras']; noche: boolean }) {
  const P = pinturaRuta(noche); return <>
    <GeoJSONSource id="otras" data={otras ?? VACIO}><Layer id="r-otras" type="line" beforeId="ancla-ruta" layout={L} paint={P.otra} /></GeoJSONSource>
    <GeoJSONSource id="ruta" data={ruta ?? VACIO}><Layer id="r-borde" type="line" beforeId="ancla-ruta" layout={L} paint={P.borde} /><Layer id="r-linea" type="line" beforeId="ancla-ruta" layout={{ 'line-cap': 'butt', 'line-join': 'round' }} paint={P.linea} /></GeoJSONSource></>;
});
const Sitios = React.memo(function Sitios({ sitios, elegido, noche }: { sitios: PropsMapa['sitios']; elegido: PropsMapa['elegido']; noche: boolean }) {
  const P = pinturaSitios(noche); return <>
    <GeoJSONSource id="sitios" data={sitios ?? VACIO}><Layer id="s-puntos" type="circle" paint={P.circulo} /><Layer id="s-nombres" type="symbol" layout={P.letras} paint={P.tinta} /></GeoJSONSource>
    <GeoJSONSource id="elegido" data={punto(elegido)}><Layer id="s-elegido" type="circle" paint={P.elegido} /></GeoJSONSource></>;
});
/** El coche cuando se mira el mapa por libre. Se desliza de una senal a la siguiente sin redibujar nada mas. */
const Coche = React.memo(function Coche({ juego, lon, lat, rumbo, camara, ms, oculto }: { juego: string; lon: number; lat: number; rumbo: number; camara: number; ms: number; oculto: boolean }) {
  const [x, pon] = useState<[number, number]>([lon, lat]), ya = useRef(x);
  useEffect(() => {
    const a = ya.current, lejos = Math.abs(a[0] - lon) + Math.abs(a[1] - lat) > 0.004; if (oculto || !ms || lejos) { ya.current = [lon, lat]; pon([lon, lat]); return; }
    const t0 = Date.now(), id = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms); ya.current = [a[0] + (lon - a[0]) * k, a[1] + (lat - a[1]) * k]; pon(ya.current); if (k >= 1) clearInterval(id); }, 40); return () => clearInterval(id);
  }, [lon, lat, ms, oculto]);
  const f = Math.round((((rumbo - camara) % 360) + 360) % 360 / (360 / FOTOGRAMAS)) % FOTOGRAMAS;
  return <GeoJSONSource id="coche" data={oculto ? VACIO : punto(x, `${juego}-${f}`)}><Layer id="r-coche" type="symbol" layout={{ 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', 'icon-size': tamanoCoche(1) }} /></GeoJSONSource>;
});
export function Mapa(p: PropsMapa) {
  const cam = useRef<CameraRef>(null), [rumbo, ponRumbo] = useState(p.camara.rumbo ?? 0), c = p.camara, inicial = useRef(c).current;
  const margen = { top: c.margen?.arriba ?? 0, bottom: c.margen?.abajo ?? 0, left: c.margen?.izquierda ?? 0, right: c.margen?.derecha ?? 0 };
  const mueve = (ms: number) => { if (c.caja) cam.current?.fitBounds(c.caja, { padding: margen, duration: ms, pitch: 0, bearing: 0 }); else cam.current?.easeTo({ center: c.centro, zoom: c.zoom, pitch: c.inclinacion ?? 0, bearing: c.rumbo ?? 0, padding: margen, duration: ms, easing: 'linear' }); if (!c.caja) ponRumbo(c.rumbo ?? 0); };
  useEffect(() => { mueve(c.ms ?? 0); }, [p.camara]);
  const juego = p.coche?.juego, imagenes = useMemo(() => (juego ? Object.fromEntries(fotogramas(juego).map((s, i) => [`${juego}-${i}`, s])) : {}), [juego]);
  const mira = (e: { nativeEvent: { bounds: unknown; zoom: number; center: unknown } }) => p.alMoverse?.({ caja: e.nativeEvent.bounds as Vista['caja'], zoom: e.nativeEvent.zoom, centro: e.nativeEvent.center as [number, number] });
  return <MapaNativo style={StyleSheet.absoluteFill} mapStyle={p.estilo} attribution={false} logo={false} compass={false} dragPan={!p.quieto} touchZoom={!p.quieto} touchRotate={!p.quieto} touchPitch={!p.quieto} pointerEvents={p.quieto ? 'none' : 'auto'}
    onDidFinishLoadingMap={() => mueve(0)} onPress={(e) => { const [lon, lat] = e.nativeEvent.lngLat; p.alTocar?.(lon, lat); }} onRegionWillChange={(e) => { if (e.nativeEvent.userInteraction) p.alMoverADedo?.(); }} onRegionIsChanging={(e) => { if (e.nativeEvent.userInteraction) ponRumbo(e.nativeEvent.bearing); }} onRegionDidChange={p.alMoverse ? mira : undefined}>
    <Camera ref={cam} initialViewState={{ center: inicial.centro, zoom: inicial.zoom, pitch: inicial.inclinacion ?? 0, bearing: inicial.rumbo ?? 0 }} />
    {juego ? <Images images={imagenes as never} /> : null}
    <Lineas ruta={p.ruta} otras={p.otras} noche={p.noche} />
    {p.sitios !== undefined ? <Sitios sitios={p.sitios} elegido={p.elegido} noche={p.noche} /> : null}
    <GeoJSONSource id="destino" data={punto(p.destino)}><Layer id="r-destino" type="circle" paint={{ 'circle-radius': 10, 'circle-color': p.noche ? '#edf1f4' : '#26323d', 'circle-stroke-color': '#cfe3c4', 'circle-stroke-width': 5 }} /></GeoJSONSource>
    {p.coche && juego ? <Coche juego={juego} lon={p.coche.lon} lat={p.coche.lat} rumbo={p.coche.rumbo} camara={rumbo} ms={p.coche.ms ?? 0} oculto={!!p.coche.oculto} /> : null}
  </MapaNativo>;
}
