import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import { Icono } from '../ui/Icono';
import { Boton, Redondo, T, km, minutos } from '../ui/piezas';
import { DUREZA, useTema } from '../ui/tema';
import { Mapa } from '../ui/Mapa';
import { cajaDe, rutaGeo, useEstilo } from '../ui/mapaComun';
import { ajusta, cambiaFavorito, esFavorito, estado, useEstado, type Sitio } from '../estado/tienda';
import { planifica, type Opcion } from '../nucleo/planifica';
import type { Bonita, Estilo, Evitar } from '../nucleo/peticion';
import type { Ruta } from '../nucleo/tipos';
import { motor } from '../plataforma/motor';
import { cambia, ve, vuelve } from '../navega';
import { alElegirParada } from './Buscar';
import { prepara } from './Salida';
import { avisaLlegada } from './avisa';
const NOMBRE = { rapida: 'Rápida', corta: 'Corta', curvas: 'De curvas' } as const, EV: [keyof Evitar, string][] = [['peajes', 'Peajes'], ['autopistas', 'Autopistas'], ['tierra', 'Tierra'], ['ferris', 'Ferris']];
/** La ruta estirada: cada curva en su sitio y con su color. De un vistazo se ve cual tiene mas. */
export function Tira({ r }: { r: Ruta }) { const C = useTema(); return <Svg width="100%" height={8} viewBox="0 0 300 8" preserveAspectRatio="none"><Rect width={300} height={8} rx={2} fill={C.apagado} />{r.curvas.filter((c) => c.n <= 5).map((c) => <Rect key={c.ini} x={(c.ini / r.total) * 300} width={Math.max(1.4, ((c.fin - c.ini) / r.total) * 300)} height={8} fill={DUREZA[c.n]} />)}</Svg>; }
export function Rutas({ destino, paradas, estilo: pedido }: { destino: Sitio; paradas: Sitio[]; estilo?: Estilo }) {
  const C = useTema(), i = useSafeAreaInsets(), { width: w, height: h } = useWindowDimensions(), ancho = w > h, [op, ponOp] = useState<Opcion[]>([]), [tocada, ponCual] = useState<number | null>(null), [fin, ponFin] = useState(false), [error, ponError] = useState(''), [abre, ponAbre] = useState(false), evitar = useEstado((e) => e.ajustes.evitar), aqui = useEstado((e) => e.aqui), zonas = useEstado((e) => e.zonas), fav = useEstado(() => esFavorito(destino)), hayAqui = !!aqui, estilo = useEstilo(destino.punto);
  useEffect(() => {
    let vivo = true; ponOp([]); ponFin(false); ponError(''); if (!aqui || !zonas.length) return;
    void (async () => { try { const b: Bonita[] = []; for (const z of zonas) b.push(...(await z.base.todas<Bonita>('SELECT * FROM bonitas').catch(() => []))); await planifica(motor, [aqui.punto, ...paradas.map((p) => p.punto), destino.punto], evitar, b, (o) => { if (vivo) ponOp(o); }); } catch (e) { if (vivo) ponError(/\b(170|171|442)\b|No path|no suitable|unreachable|not connected|unconnected|different regions/i.test(String(e)) ? 'No encuentro camino hasta ahí con los mapas que tienes. Puede que falte descargar una comunidad del recorrido.' : 'No he podido calcular la ruta. Prueba otra vez.'); console.log('ruta', String(e)); } if (vivo) ponFin(true); })(); return () => { vivo = false; };
  }, [hayAqui, evitar, zonas.length]);
  const cual = tocada ?? Math.max(0, op.findIndex((o) => o.estilo === pedido)), sel = op[Math.min(cual, op.length - 1)], ruta = useMemo(() => (sel ? rutaGeo(sel.ruta) : null), [sel]), otras = useMemo<GeoJSON.FeatureCollection>(() => ({ type: 'FeatureCollection', features: op.filter((o) => o !== sel).flatMap((o) => rutaGeo(o.ruta, false).features) }), [op, sel]);
  const alto = ancho ? h : Math.min(h * 0.62, 548), camara = useMemo(() => (op.length ? { centro: [destino.punto[1], destino.punto[0]] as [number, number], zoom: 11, caja: cajaDe(op.map((o) => o.ruta)), margen: ancho ? { arriba: 40, abajo: 40, izquierda: 440, derecha: 40 } : { arriba: i.top + 70, abajo: alto + 24, izquierda: 40, derecha: 40 } } : { centro: [destino.punto[1], destino.punto[0]] as [number, number], zoom: 12.5, margen: ancho ? { izquierda: 400 } : { abajo: alto } }), [op.length, ancho, alto]);
  const sale = (prueba: boolean) => { if (!sel) return; prepara({ destino, paradas, opcion: sel, prueba }); cambia({ p: 'salida' }); }, coche = estado().ajustes.coche; void coche;
  const evita = EV.filter(([k]) => evitar[k]).map(([, n]) => n.toLowerCase()), frase = evita.length ? `Evitar ${evita.length > 1 ? `${evita.slice(0, -1).join(', ')} y ${evita[evita.length - 1]}` : evita[0]}` : 'Sin evitar nada';
  return <View style={{ flex: 1, backgroundColor: C.fondo }}>
    <Mapa estilo={estilo} noche={C.noche} camara={camara} ruta={ruta} otras={otras} destino={[destino.punto[1], destino.punto[0]]} />
    <Redondo icono="atras" nombre="Volver" alPulsar={vuelve} style={{ position: 'absolute', top: i.top + 8, left: ancho ? 436 : 14 }} /><Redondo icono="estrella" nombre={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'} activo={fav} alPulsar={() => cambiaFavorito(destino)} style={{ position: 'absolute', top: i.top + 8, right: 14 }} />
    <T t={11} medio style={{ position: 'absolute', right: 12, bottom: ancho ? 8 : alto + 6 }}>© OpenStreetMap</T>
    <View style={{ position: 'absolute', left: 0, bottom: 0, right: ancho ? undefined : 0, width: ancho ? 420 : undefined, top: ancho ? 0 : undefined, height: ancho ? undefined : alto, backgroundColor: C.fondo, borderTopLeftRadius: ancho ? 0 : 10, borderTopRightRadius: 10, paddingTop: ancho ? i.top + 14 : 18 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 10 }}>
        <T t={23} peso="fuerte" lineas={2}>{destino.nombre}</T><T t={16} medio lineas={2}>{paradas.length ? `Pasando por ${paradas.map((p) => p.nombre).join(' y ')}` : destino.detalle}</T>
        <View style={{ gap: 10, marginTop: 12 }}>{op.map((o, k) => <Pressable key={o.estilo} accessibilityRole="radio" accessibilityState={{ selected: o === sel }} onPress={() => ponCual(k)} style={{ borderRadius: 7, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 14, borderWidth: 2.5, borderColor: o === sel ? C.accion : C.papel, backgroundColor: C.papel }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T t={19} peso="fuerte">{NOMBRE[o.estilo]}</T><T t={19} peso="fuerte">{minutos(o.ruta.segundos)}</T></View><T t={15} medio style={{ marginBottom: 7 }}>{[km(o.ruta.total), `${o.curvas} curvas`, o.ruta.peaje ? 'con peaje' : '', o.ruta.ferri ? 'con ferri' : '', o.ruta.tierra ? 'con tramo de tierra' : ''].filter(Boolean).join(', ')}</T><Tira r={o.ruta} /></Pressable>)}
          {!fin && !error ? <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', height: 50 }}><ActivityIndicator color={C.medio} /><T medio>{!hayAqui ? 'Buscando tu posición' : op.length ? 'Buscando una con más curvas' : 'Calculando rutas'}</T></View> : null}{error ? <T t={17}>{error}</T> : null}</View>
        <Pressable accessibilityRole="button" onPress={() => ponAbre(!abre)} style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 48, alignItems: 'center', marginTop: 4 }}><T t={16} medio style={{ flex: 1 }}>{frase}</T><T t={16} peso="fuerte">{abre ? 'Cerrar' : 'Cambiar'}</T></Pressable>
        {abre ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>{EV.map(([k, n]) => <Pressable key={k} accessibilityRole="checkbox" accessibilityState={{ checked: evitar[k] }} onPress={() => ajusta({ evitar: { ...evitar, [k]: !evitar[k] } })} style={{ height: 48, paddingHorizontal: 16, borderRadius: 7, flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: evitar[k] ? C.accion : C.papel }}>{evitar[k] ? <Icono de="ok" t={18} color={C.sobreAccion} /> : null}<T t={17} color={evitar[k] ? C.sobreAccion : undefined} style={{ marginTop: 2 }}>{n}</T></Pressable>)}</View> : null}
        <Pressable accessibilityRole="button" onPress={() => { alElegirParada((s) => cambia({ p: 'rutas', destino, paradas: [...paradas, s] })); ve({ p: 'buscar', para: 'parada' }); }} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}><Icono de="parada" t={24} /><T t={17} peso="media" style={{ marginTop: 2 }}>Añadir una parada</T></Pressable>
        {sel ? <Pressable accessibilityRole="button" onPress={() => void avisaLlegada(destino.nombre, Date.now() + sel.ruta.segundos * 1000)} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 48 }}><Icono de="reloj" t={24} /><T t={17} peso="media" style={{ marginTop: 2 }}>Avisar de cuándo llego</T></Pressable> : null}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 22, paddingBottom: i.bottom + 14, paddingTop: 8 }}><Boton tono="suave" apagado={!sel} alPulsar={() => sale(true)} style={{ paddingHorizontal: 20 }}>Probar</Boton><Boton apagado={!sel} alPulsar={() => sale(false)} style={{ flex: 1 }}>Salir</Boton></View>
    </View></View>;
}
