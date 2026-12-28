import React, { useEffect, useRef } from 'react';
import * as M from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { pinturaRuta, tamanoCoche } from './estiloMapa';
import { fotogramas, FOTOGRAMAS } from '../coches';
import type { PropsMapa } from './Mapa.tipos';
// Mapa para el navegador del ordenador: simulador y fotos. En el movil manda Mapa.tsx.
M.setWorkerUrl('/maplibre-gl-worker.mjs');
const NITIDEZ = 2.1, VACIO: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] }, giro = (a: number) => ((a % 360) + 360) % 360;
export function Mapa(p: PropsMapa) {
  const caja = useRef<HTMLDivElement>(null), mapa = useRef<M.Map | null>(null), listo = useRef(false), ult = useRef(p); ult.current = p; const juego = useRef('');
  const punto = (x: [number, number] | null | undefined, props: object): GeoJSON.FeatureCollection => (x ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: x } }] } : VACIO);
  const cochecito = (m: M.Map) => { const c = ult.current.coche; if (!c) return punto(null, {}); const f = Math.round(giro(c.rumbo - m.getBearing()) / (360 / FOTOGRAMAS)) % FOTOGRAMAS; return punto([c.lon, c.lat], { i: `${c.juego}-${f}` }); };
  const capas = (m: M.Map) => {
    const q = ult.current, P = pinturaRuta(q.noche); const s = (id: string, d: GeoJSON.FeatureCollection) => { const x = m.getSource(id) as M.GeoJSONSource | undefined; if (x) x.setData(d); else m.addSource(id, { type: 'geojson', data: d }); };
    s('otras', q.otras ?? VACIO); s('ruta', q.ruta ?? VACIO); s('destino', punto(q.destino, {})); s('coche', cochecito(m)); const ya = m.getLayer('r-borde');
    if (!ya) {
      const l = { 'line-cap': 'round', 'line-join': 'round' } as const, a = m.getStyle().layers.find((x) => x.id.startsWith('portales-'))?.id;
      m.addLayer({ id: 'r-otras', type: 'line', source: 'otras', layout: l, paint: P.otra }, a); m.addLayer({ id: 'r-borde', type: 'line', source: 'ruta', layout: l, paint: P.borde }, a); m.addLayer({ id: 'r-linea', type: 'line', source: 'ruta', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: P.linea }, a);
      m.addLayer({ id: 'r-destino', type: 'circle', source: 'destino', paint: { 'circle-radius': 10, 'circle-color': q.noche ? '#edf1f4' : '#26323d', 'circle-stroke-color': '#cfe3c4', 'circle-stroke-width': 5 } });
      m.addLayer({ id: 'r-coche', type: 'symbol', source: 'coche', layout: { 'icon-image': ['get', 'i'], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-rotation-alignment': 'viewport', 'icon-pitch-alignment': 'viewport', 'icon-size': tamanoCoche(NITIDEZ) } });
    }
  };
  const imagenes = async (m: M.Map) => { const j = ult.current.coche?.juego, vivo = () => mapa.current === m; if (!j || juego.current === j && m.hasImage(`${j}-0`)) return; juego.current = j; await Promise.all(fotogramas(j).map(async (u, i) => { const n = `${j}-${i}`; if (!vivo() || m.hasImage(n)) return; const im = await m.loadImage(u as unknown as string); if (vivo() && !m.hasImage(n)) m.addImage(n, im.data, { pixelRatio: NITIDEZ }); })); if (vivo() && m.getSource('coche')) (m.getSource('coche') as M.GeoJSONSource).setData(cochecito(m)); };
  const camara = (m: M.Map, de: boolean) => { const c = ult.current.camara, g = { top: c.margen?.arriba ?? 0, bottom: c.margen?.abajo ?? 0, left: c.margen?.izquierda ?? 0, right: c.margen?.derecha ?? 0 }; if (c.caja) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.fitBounds([[c.caja[0], c.caja[1]], [c.caja[2], c.caja[3]]], { padding: g, duration: 0, maxZoom: 15.5 }); return; } const o = { center: c.centro, zoom: c.zoom, pitch: c.inclinacion ?? 0, bearing: c.rumbo ?? 0, padding: g }; if (de && c.ms) m.easeTo({ ...o, duration: c.ms, easing: (t) => t }); else m.jumpTo(o); };
  useEffect(() => {
    const m = new M.Map({ container: caja.current!, style: p.estilo, attributionControl: false, fadeDuration: 0, canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true }, maxPitch: 70, center: p.camara.centro, zoom: p.camara.zoom }); mapa.current = m;
    m.on('style.load', () => { listo.current = true; capas(m); void imagenes(m); camara(m, false); }); m.on('move', () => { const s = m.getSource('coche') as M.GeoJSONSource | undefined; if (s && ult.current.coche) s.setData(cochecito(m)); });
    m.on('click', (e) => ult.current.alTocar?.(e.lngLat.lng, e.lngLat.lat)); m.on('dragstart', () => ult.current.alMoverADedo?.()); m.on('error', (e) => console.log('mapa:', e.error?.message)); const G = globalThis as { mapaListo?: number }, cargando = () => { G.mapaListo = Infinity; }; m.on('dataloading', cargando); m.on('movestart', cargando); m.on('idle', () => { G.mapaListo = Date.now(); }); // para las fotos: Infinity es que aun faltan trozos
    const o = new ResizeObserver(() => { m.resize(); camara(m, false); }); o.observe(caja.current!); return () => { o.disconnect(); mapa.current = null; m.remove(); G.mapaListo = undefined; };
  }, []);
  const est = useRef(p.estilo); useEffect(() => { if (mapa.current && est.current !== p.estilo) { est.current = p.estilo; listo.current = false; juego.current = ''; mapa.current.setStyle(p.estilo, { diff: false }); } }, [p.estilo]);
  useEffect(() => { if (mapa.current && listo.current) capas(mapa.current); }, [p.ruta, p.otras, p.destino]);
  useEffect(() => { const m = mapa.current; if (!m || !listo.current) return; void imagenes(m); (m.getSource('coche') as M.GeoJSONSource | undefined)?.setData(cochecito(m)); }, [p.coche?.lon, p.coche?.lat, p.coche?.rumbo, p.coche?.juego]);
  useEffect(() => { if (mapa.current && listo.current) camara(mapa.current, true); }, [p.camara]);
  return <div ref={caja} style={{ position: 'absolute', inset: 0, pointerEvents: p.quieto ? 'none' : 'auto' }} />;
}
