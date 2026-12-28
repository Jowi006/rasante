import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono, Logo } from '../ui/Icono';
import { Boton, Fila, Pagina, T, km } from '../ui/piezas';
import { useTema } from '../ui/tema';
import { ajusta, useEstado, type Sitio } from '../estado/tienda';
import { empiezaEn, ve } from '../navega';
import { metros } from '../nucleo/geo';
import { permiso } from '../plataforma/gps';
export const irA = (s: Sitio) => ve({ p: 'rutas', destino: s, paradas: [] });

export function Bienvenida() {
  const C = useTema(), P: [string, string, string][] = [['ajuste', 'El número es la forma de la curva', 'Del 1, muy cerrada, al 6, casi recta. No dice a qué velocidad tomarla.'], ['calle', 'Mandan las señales', 'Si la carretera dice otra cosa, haz caso a la carretera. El mapa puede estar equivocado.'], ['meta', 'Tus viajes se quedan aquí', 'Sin cuentas, sin anuncios y sin enviar tu ubicación a nadie.']];
  return <Pagina pie={<Boton alPulsar={async () => { await permiso().catch(() => false); ajusta({ visto: true }); empiezaEn({ p: 'inicio' }); }}>Entendido</Boton>}>
    <ScrollView contentContainerStyle={{ paddingTop: 34, paddingBottom: 20 }}><Logo t={64} /><T t={34} peso="fuerte" style={{ marginTop: 22 }}>Rasante</T><T t={19} medio style={{ marginTop: 6 }}>Un copiloto que te canta la carretera. Es para carretera abierta: no hay cronómetro, ni tiempos, ni récords.</T>
      <View style={{ marginTop: 30, gap: 24 }}>{P.map(([i, t, d]) => <View key={t} style={{ flexDirection: 'row', gap: 16 }}><View style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: C.bruma, alignItems: 'center', justifyContent: 'center' }}><Icono de={i} /></View><View style={{ flex: 1 }}><T t={19} peso="fuerte">{t}</T><T t={17} medio style={{ marginTop: 2 }}>{d}</T></View></View>)}</View></ScrollView>
  </Pagina>;
}
export function Inicio() {
  const C = useTema(), i = useSafeAreaInsets(), casa = useEstado((e) => e.casa), trabajo = useEstado((e) => e.trabajo), rec = useEstado((e) => e.recientes), aqui = useEstado((e) => e.aqui), hay = useEstado((e) => e.zonas.length > 0);
  const lejos = (s: Sitio) => (aqui ? km(metros(aqui.punto, s.punto)) : ''), atajo = ({ s, n, icono, fondo, que }: { s: Sitio | null; n: string; icono: string; fondo: string; que: 'casa' | 'trabajo' }) => <Pressable accessibilityRole="button" accessibilityLabel={n} onPress={() => (s ? irA(s) : ve({ p: 'buscar', para: que }))} onLongPress={() => ve({ p: 'buscar', para: que })} style={({ pressed }) => ({ flex: 1, backgroundColor: fondo, borderRadius: 14, height: 108, padding: 16, justifyContent: 'space-between', opacity: pressed ? 0.75 : 1 })}><Icono de={icono} /><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><T t={18} peso="fuerte">{n}</T><T t={16} medio>{s ? lejos(s) : 'Poner'}</T></View></Pressable>;
  const pestana = ({ icono, n, p }: { icono: string; n: string; p: 'mapas' | 'voces' | 'coche' | 'ajustes' }) => <Pressable accessibilityRole="button" accessibilityLabel={n} onPress={() => ve({ p })} style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 12, opacity: pressed ? 0.6 : 1 })}><Icono de={icono} color={C.medio} /><T t={14} medio>{n}</T></Pressable>;
  return <View style={{ flex: 1, backgroundColor: C.fondo }}><ScrollView contentContainerStyle={{ paddingTop: i.top + 18, paddingHorizontal: 22, paddingBottom: 20 }}>
    <View style={{ flexDirection: 'row', gap: 11, alignItems: 'center' }}><Logo /><T t={22} peso="fuerte" style={{ marginTop: 4 }}>Rasante</T></View>
    <Pressable accessibilityRole="search" accessibilityLabel="Buscar destino" onPress={() => ve({ p: 'buscar' })} style={{ marginTop: 28, height: 66, borderRadius: 14, backgroundColor: C.papel, borderWidth: 1, borderColor: C.linea, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 18 }}><Icono de="lupa" color={C.medio} /><T t={19} medio style={{ flex: 1, marginTop: 3 }}>Buscar destino</T><Icono de="micro" /></Pressable>
    {!hay ? <Pressable onPress={() => ve({ p: 'mapas' })} style={{ marginTop: 12, backgroundColor: C.aviso, borderRadius: 14, padding: 16 }}><T t={17} peso="media">Falta un mapa. Descarga tu comunidad para empezar.</T></Pressable> : null}
    <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>{atajo({ s: casa, n: 'Casa', icono: 'casa', fondo: C.bruma, que: 'casa' })}{atajo({ s: trabajo, n: 'Trabajo', icono: 'curro', fondo: C.salvia, que: 'trabajo' })}</View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 30, minHeight: 44 }}><T t={18} peso="fuerte">Recientes</T><Pressable accessibilityRole="button" onPress={() => ve({ p: 'favoritos' })} hitSlop={12} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icono de="estrella" t={20} /><T t={17} peso="media" style={{ marginTop: 2 }}>Favoritos</T></Pressable></View>
    {rec.length ? rec.slice(0, 6).map((s, k, a) => <Fila key={`${s.punto}`} icono="reloj" titulo={s.nombre} detalle={s.detalle} derecha={lejos(s)} alPulsar={() => irA(s)} final={k === a.length - 1} />) : <T medio style={{ marginTop: 4 }}>Aquí saldrán los últimos sitios a los que vayas.</T>}
  </ScrollView><View style={{ flexDirection: 'row', backgroundColor: C.papel, borderTopWidth: 1, borderColor: C.linea, paddingBottom: i.bottom }}>{pestana({ icono: 'mapa', n: 'Mapas', p: 'mapas' })}{pestana({ icono: 'voz', n: 'Voces', p: 'voces' })}{pestana({ icono: 'coche', n: 'Coche', p: 'coche' })}{pestana({ icono: 'ajuste', n: 'Ajustes', p: 'ajustes' })}</View></View>;
}
