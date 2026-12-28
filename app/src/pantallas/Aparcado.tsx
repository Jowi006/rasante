import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Boton, Pagina, T, km } from '../ui/piezas';
import { useTema } from '../ui/tema';
import { Mapa } from '../ui/Mapa';
import { useEstilo } from '../ui/mapaComun';
import { aparca, pon, useEstado } from '../estado/tienda';
import { descifra, metros } from '../nucleo/geo';
import { andando } from '../nucleo/parar';
import type { LatLon } from '../nucleo/tipos';
import { motor } from '../plataforma/motor';
import { juegoDe } from '../coches';
import { inicio, ve, vuelve } from '../navega';
/** «hoy a las 18:40», «ayer», «hace 3 días». */
export function cuando(t: number, ahora = Date.now()): string { const d = new Date(t), dias = Math.round((new Date(ahora).setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), h = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; return dias <= 0 ? `hoy a las ${h}` : dias === 1 ? `ayer a las ${h}` : `hace ${dias} días`; }
/** Donde se quedo el coche y el camino a pie hasta el. */
export function Aparcado() {
  const C = useTema(), a = useEstado((e) => e.aparcado), aqui = useEstado((e) => e.aqui), coche = useEstado((e) => e.ajustes.coche), estilo = useEstilo(a?.punto ?? null), [via, ponVia] = useState<{ puntos: LatLon[]; metros: number; recto: boolean } | null>(null), p = aqui?.punto;
  // se vuelve a calcular cada 40 metros andados
  const paso = p ? `${Math.round(p[0] * 2500)},${Math.round(p[1] * 2000)}` : '';
  useEffect(() => { let vivo = true; if (!a || !p || metros(p, a.punto) > 20000) { ponVia(null); return; } void andando(motor, p, a.punto, descifra).then((x) => { if (vivo) ponVia(x); }); return () => { vivo = false; }; }, [paso, a]);
  const ruta = useMemo<GeoJSON.FeatureCollection | null>(() => (via ? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: { n: 0 }, geometry: { type: 'LineString', coordinates: via.puntos.map((x) => [x[1], x[0]]) } }] } : null), [via]);
  const camara = useMemo(() => { const c = a?.punto ?? [42.85, -2.67]; if (!p || !a || metros(p, a.punto) < 40 || metros(p, a.punto) > 20000) return { centro: [c[1], c[0]] as [number, number], zoom: 17 }; return { centro: [c[1], c[0]] as [number, number], zoom: 16, caja: [Math.min(p[1], c[1]), Math.min(p[0], c[0]), Math.max(p[1], c[1]), Math.max(p[0], c[0])] as [number, number, number, number], margen: { arriba: 60, abajo: 60, izquierda: 50, derecha: 50 } }; }, [a, paso]);
  const lejos = p && a ? via?.metros ?? metros(p, a.punto) : null;
  if (!a) return <Pagina titulo="Tu coche" alVolver={vuelve} pie={<Boton icono="parking" apagado={!p} alPulsar={() => { if (p) void aparca(p); }}>Está aquí</Boton>}><T t={18} medio style={{ marginTop: 10 }}>Al terminar un viaje guardo dónde se queda el coche. También puedes guardarlo tú ahora.</T></Pagina>;
  return <Pagina sinRelleno titulo="Tu coche" alVolver={vuelve} pie={<View style={{ gap: 10 }}><Boton icono="parking" tono="suave" apagado={!p} alPulsar={() => { if (p) void aparca(p); }}>Ahora está aquí</Boton><View style={{ flexDirection: 'row', gap: 10 }}><Boton tono="suave" style={{ flex: 1 }} alPulsar={() => ve({ p: 'rutas', destino: { nombre: 'Tu coche', detalle: a.cerca, punto: a.punto, tipo: 'aparcamiento' }, paradas: [] })}>Ir en otro coche</Boton><Boton tono="suave" icono="basura" style={{ paddingHorizontal: 16 }} alPulsar={() => { pon({ aparcado: null }); inicio(); }}>Borrar</Boton></View></View>}>
    <View style={{ paddingHorizontal: 22, gap: 2 }}><T t={26} peso="fuerte">{lejos === null ? 'Buscando tu posición' : lejos < 25 ? 'Está aquí mismo' : `A ${km(lejos)}${via && !via.recto ? ', andando' : ''}`}</T><T t={17} medio>{[a.cerca, cuando(a.cuando)].filter(Boolean).join(', ')}</T></View>
    <View style={{ flex: 1, margin: 22, marginBottom: 8, borderRadius: 9, overflow: 'hidden', backgroundColor: C.suave }}><Mapa estilo={estilo} noche={C.noche} camara={camara} ruta={ruta} coche={{ lon: a.punto[1], lat: a.punto[0], rumbo: 0, juego: juegoDe(coche.modelo, coche.color) }} elegido={p ? [p[1], p[0]] : null} /><T t={11} medio style={{ position: 'absolute', right: 12, bottom: 8 }}>© OpenStreetMap</T></View>
  </Pagina>;
}
