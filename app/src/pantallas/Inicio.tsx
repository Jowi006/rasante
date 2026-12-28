import React, { useEffect, useState } from 'react';
import { BackHandler, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Franjas, Icono, Logo } from '../ui/Icono';
import { Boton, Fila, Pagina, T, km } from '../ui/piezas';
import { MARCA, sobre, useTema } from '../ui/tema';
import { ajusta, useEstado, type Sitio } from '../estado/tienda';
import { empiezaEn, ve } from '../navega';
import { metros } from '../nucleo/geo';
import { hayDictado } from '../plataforma/dictado';
import { permiso } from '../plataforma/gps';
import { MapaInicio } from './MapaInicio';
import { cuando } from './Aparcado';
export const irA = (s: Sitio) => ve({ p: 'rutas', destino: s, paradas: [] });

export function Bienvenida() {
  const C = useTema(), P: [string, string, string][] = [['ajuste', 'El número es la forma de la curva', 'Del 1, muy cerrada, al 6, casi recta. No dice a qué velocidad tomarla.'], ['calle', 'Mandan las señales', 'Si la carretera dice otra cosa, haz caso a la carretera. El mapa puede estar equivocado.'], ['meta', 'Tus viajes se quedan aquí', 'Sin cuentas, sin anuncios y sin enviar tu ubicación a nadie.']];
  return <Pagina pie={<Boton alPulsar={async () => { await permiso().catch(() => false); ajusta({ visto: true }); empiezaEn({ p: 'inicio' }); }}>Entendido</Boton>}>
    <ScrollView contentContainerStyle={{ paddingTop: 34, paddingBottom: 20 }}><Logo t={84} /><View style={{ marginTop: 22, flexDirection: 'row', alignItems: 'center', gap: 14 }}><T t={40} peso="gruesa">Rasante</T><Franjas alto={26} /></View><T t={19} medio style={{ marginTop: 6 }}>Un copiloto que te canta la carretera. Es para carretera abierta: no hay cronómetro, ni tiempos, ni récords.</T>
      <View style={{ marginTop: 30, gap: 24 }}>{P.map(([i, t, d], k) => <View key={t} style={{ flexDirection: 'row', gap: 16 }}><View style={{ width: 48, height: 48, borderRadius: 7, backgroundColor: [MARCA.rojo, MARCA.amarillo, MARCA.azul][k], alignItems: 'center', justifyContent: 'center' }}><Icono de={i} color={sobre([MARCA.rojo, MARCA.amarillo, MARCA.azul][k]!)} /></View><View style={{ flex: 1 }}><T t={19} peso="fuerte">{t}</T><T t={17} medio style={{ marginTop: 2 }}>{d}</T></View></View>)}</View></ScrollView>
  </Pagina>;
}
export function Inicio() {
  const C = useTema(), i = useSafeAreaInsets(), { width: w, height: h } = useWindowDimensions(), ancho = w > h, casa = useEstado((e) => e.casa), trabajo = useEstado((e) => e.trabajo), rec = useEstado((e) => e.recientes), aqui = useEstado((e) => e.aqui), aparcado = useEstado((e) => e.aparcado), hay = useEstado((e) => e.zonas.length > 0), [grande, ponGrande] = useState(false);
  useEffect(() => { if (!grande) return; const b = BackHandler.addEventListener?.('hardwareBackPress', () => { ponGrande(false); return true; }); return () => b?.remove(); }, [grande]);
  const lejos = (s: Sitio) => (aqui ? km(metros(aqui.punto, s.punto)) : ''), atajo = ({ s, n, icono, fondo, que }: { s: Sitio | null; n: string; icono: string; fondo: string; que: 'casa' | 'trabajo' }) => <Pressable accessibilityRole="button" accessibilityLabel={n} onPress={() => (s ? irA(s) : ve({ p: 'buscar', para: que }))} onLongPress={() => ve({ p: 'buscar', para: que })} style={({ pressed }) => ({ flex: 1, backgroundColor: fondo, borderRadius: 7, height: 62, paddingHorizontal: 14, gap: 10, flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.75 : 1 })}><Icono de={icono} color={sobre(fondo)} /><View style={{ flex: 1 }}><T t={18} peso="gruesa" color={sobre(fondo)} lineas={1}>{n}</T><T t={14} color={sobre(fondo)} lineas={1}>{s ? lejos(s) : 'Poner'}</T></View></Pressable>;
  const pestana = ({ icono, n, p }: { icono: string; n: string; p: 'mapas' | 'voces' | 'coche' | 'ajustes' }) => <Pressable accessibilityRole="button" accessibilityLabel={n} onPress={() => ve({ p })} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}><Icono de={icono} color={C.medio} /><T t={14} medio>{n}</T></Pressable>;
  return <View style={{ flex: 1, backgroundColor: C.fondo, flexDirection: ancho ? 'row' : 'column' }}>
    <View style={grande ? { flex: 1 } : ancho ? { width: '52%' } : { height: Math.round(h * 0.5) }}><MapaInicio grande={grande} alCambiar={() => ponGrande(!grande)} /></View>
    {grande ? null : <View style={{ flex: 1 }}><ScrollView contentContainerStyle={{ paddingTop: ancho ? i.top + 14 : 14, paddingHorizontal: 18, paddingBottom: 16 }}>
      {!hay ? <Pressable onPress={() => ve({ p: 'mapas' })} style={{ marginBottom: 12, backgroundColor: C.aviso, borderRadius: 7, padding: 16 }}><T t={17} peso="media" color={sobre(C.aviso)}>Falta un mapa. Descarga tu comunidad para empezar.</T></Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Dime el viaje" onPress={() => ve({ p: 'encargo', oir: hayDictado() })} style={({ pressed }) => ({ minHeight: 64, borderRadius: 7, backgroundColor: C.accion, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, marginBottom: 12, opacity: pressed ? 0.8 : 1 })}><Icono de="micro" t={28} color={C.sobreAccion} /><View style={{ flex: 1 }}><T t={18} peso="gruesa" color={C.sobreAccion}>Dime el viaje</T><T t={14} color={C.sobreAccion} lineas={1}>«A Murgia, pero antes a la gasolinera»</T></View></Pressable>
      <View style={{ flexDirection: 'row', gap: 12 }}>{atajo({ s: casa, n: 'Casa', icono: 'casa', fondo: C.casa, que: 'casa' })}{atajo({ s: trabajo, n: 'Trabajo', icono: 'curro', fondo: C.trabajo, que: 'trabajo' })}</View>
      {aparcado ? <Pressable accessibilityRole="button" accessibilityLabel="Tu coche aparcado" onPress={() => ve({ p: 'aparcado' })} style={({ pressed }) => ({ marginTop: 12, minHeight: 58, borderRadius: 7, backgroundColor: C.papel, borderWidth: 1, borderColor: C.linea, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, opacity: pressed ? 0.7 : 1 })}><Icono de="parking" /><View style={{ flex: 1 }}><T t={17} peso="fuerte" lineas={1}>Tu coche</T><T t={14} medio lineas={1}>{aparcado.cerca || cuando(aparcado.cuando)}</T></View><T t={15} medio>{aqui ? km(metros(aqui.punto, aparcado.punto)) : ''}</T></Pressable> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, minHeight: 44 }}><T t={18} peso="fuerte">Recientes</T><Pressable accessibilityRole="button" accessibilityLabel="Favoritos" onPress={() => ve({ p: 'favoritos' })} hitSlop={12} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icono de="estrella" t={20} /><T t={17} peso="media" style={{ marginTop: 2 }}>Favoritos</T></Pressable></View>
      {rec.length ? rec.slice(0, 6).map((s, k, a) => <Fila key={`${s.punto}`} icono="reloj" titulo={s.nombre} detalle={s.detalle} derecha={lejos(s)} alPulsar={() => irA(s)} final={k === a.length - 1} />) : <T medio style={{ marginTop: 4 }}>Aquí saldrán los últimos sitios a los que vayas.</T>}
    </ScrollView><View style={{ flexDirection: 'row', backgroundColor: C.papel, borderTopWidth: 1, borderColor: C.linea, paddingBottom: i.bottom }}>{pestana({ icono: 'mapa', n: 'Mapas', p: 'mapas' })}{pestana({ icono: 'voz', n: 'Voces', p: 'voces' })}{pestana({ icono: 'coche', n: 'Coche', p: 'coche' })}{pestana({ icono: 'ajuste', n: 'Ajustes', p: 'ajustes' })}</View></View>}
  </View>;
}
