import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { DUREZA, LETRA, MARCA, sobre, useTema } from './tema';
import { Franjas, Icono } from './Icono';
import type { Dibujo } from './flecha';
import type { Dureza } from '../nucleo/tipos';
type Peso = keyof typeof LETRA;
export function T({ children, t = 17, peso = 'normal', color, medio, style, lineas, centro }: { children: React.ReactNode; t?: number; peso?: Peso; color?: string; medio?: boolean; style?: StyleProp<TextStyle>; lineas?: number; centro?: boolean }) {
  const C = useTema(); return <Text allowFontScaling={false} numberOfLines={lineas} style={[{ fontFamily: LETRA[peso], fontSize: t, lineHeight: Math.round(t * (t > 26 ? 1.12 : 1.28)), color: color ?? (medio ? C.medio : C.tinta), textAlign: centro ? 'center' : undefined, letterSpacing: t > 26 ? -t * 0.018 : 0 }, style]}>{children}</Text>;
}
export function Boton({ children, alPulsar, icono, tono = 'azul', style, apagado, color, alto = 62 }: { children: string; alPulsar?: () => void; icono?: string; tono?: 'azul' | 'suave' | 'rojo' | 'color'; style?: StyleProp<ViewStyle>; apagado?: boolean; color?: [string, string]; alto?: number }) {
  const C = useTema(), [f, l] = color ?? (tono === 'suave' ? [C.apagado, C.tinta] : tono === 'rojo' ? [C.peligro, sobre(C.peligro)] : [C.accion, C.sobreAccion]);
  return <Pressable accessibilityRole="button" accessibilityLabel={children} disabled={apagado} onPress={alPulsar} style={({ pressed }) => [{ minHeight: alto, borderRadius: 7, backgroundColor: f, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, opacity: apagado ? 0.45 : pressed ? 0.8 : 1 }, style]}>{icono ? <Icono de={icono} t={24} color={l} /> : null}<T t={20} peso="fuerte" color={l} style={{ marginTop: 3 }}>{children}</T></Pressable>;
}
export function Redondo({ icono, nombre, alPulsar, style, activo }: { icono: string; nombre: string; alPulsar: () => void; style?: StyleProp<ViewStyle>; activo?: boolean }) { const C = useTema(); return <Pressable accessibilityRole="button" accessibilityLabel={nombre} hitSlop={8} onPress={alPulsar} style={({ pressed }) => [{ width: 56, height: 56, borderRadius: 28, backgroundColor: activo ? C.accion : C.papel, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 }, style]}><Icono de={icono} color={activo ? C.sobreAccion : undefined} /></Pressable>; }
export function Ficha({ t, dibujo, dureza, fondo, tinta }: { t: number; dibujo: Dibujo; dureza?: Dureza; fondo?: string; tinta?: string }) {
  const g = t < 45 ? 11 : 10, f = fondo ?? (dureza ? DUREZA[dureza] : MARCA.azul), c = tinta ?? sobre(f); return <View style={{ width: t, height: t, borderRadius: t * 0.1, backgroundColor: f, alignItems: 'center', justifyContent: 'center' }}><Svg width={t * 0.88} height={t * 0.88} viewBox="0 0 100 100" fill="none"><Path d={dibujo.linea} stroke={c} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" /><Path d={dibujo.punta} stroke={c} strokeWidth={g} strokeLinecap="round" strokeLinejoin="round" /></Svg></View>;
}
export function Pagina({ titulo, alVolver, children, pie, sinRelleno }: { titulo?: string; alVolver?: () => void; children: React.ReactNode; pie?: React.ReactNode; sinRelleno?: boolean }) {
  const C = useTema(), i = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: C.fondo, paddingTop: i.top + 10, paddingBottom: pie ? 0 : i.bottom }}>
    {titulo ? <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: 22, marginLeft: alVolver ? -14 : 0 }}>{alVolver ? <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={alVolver} hitSlop={10} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icono de="atras" t={30} /></Pressable> : null}<T t={31} peso="gruesa" lineas={1} style={{ flex: 1, marginTop: 4 }}>{titulo}</T><Franjas /></View> : null}
    <View style={{ flex: 1, paddingHorizontal: sinRelleno ? 0 : 22 }}>{children}</View>
    {pie ? <View style={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: i.bottom + 14 }}>{pie}</View> : null}
  </View>;
}
export function Selector<V extends string>({ valores, valor, alCambiar }: { valores: [V, string][]; valor: V; alCambiar: (v: V) => void }) {
  const C = useTema(); return <View style={{ flexDirection: 'row', backgroundColor: C.suave, borderRadius: 7, padding: 4 }}>{valores.map(([v, n]) => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ selected: v === valor }} onPress={() => alCambiar(v)} style={{ flex: 1, height: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: v === valor ? C.elegido : 'transparent' }}><T t={17} color={v === valor ? C.fondo : undefined} peso={v === valor ? 'fuerte' : 'normal'} style={{ marginTop: 2 }}>{n}</T></Pressable>)}</View>;
}
export function Interruptor({ nombre, detalle, valor, alCambiar }: { nombre: string; detalle?: string; valor: boolean; alCambiar: (v: boolean) => void }) {
  const C = useTema(); return <Pressable accessibilityRole="switch" accessibilityState={{ checked: valor }} accessibilityLabel={nombre} onPress={() => alCambiar(!valor)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 66, gap: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: C.linea, paddingVertical: 8 }}><View style={{ flex: 1 }}><T t={18} peso="media">{nombre}</T>{detalle ? <T t={15} medio>{detalle}</T> : null}</View><View style={{ width: 56, height: 34, borderRadius: 17, padding: 4, backgroundColor: valor ? C.accion : C.apagado, alignItems: valor ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: valor ? C.sobreAccion : C.papel }} /></View></Pressable>;
}
export function Fila({ icono, fondo, titulo, detalle, derecha, alPulsar, final, izquierda }: { icono?: string; fondo?: string; titulo: string; detalle?: string; derecha?: React.ReactNode; alPulsar?: () => void; final?: boolean; izquierda?: React.ReactNode }) {
  const C = useTema(); return <Pressable accessibilityRole={alPulsar ? 'button' : undefined} onPress={alPulsar} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, borderBottomWidth: final ? 0 : 1, borderColor: C.linea, opacity: pressed && alPulsar ? 0.6 : 1 })}>{izquierda ?? (icono ? <View style={{ width: fondo ? 46 : 26, height: 46, borderRadius: 7, backgroundColor: fondo, alignItems: 'center', justifyContent: 'center' }}><Icono de={icono} t={25} color={fondo ? sobre(fondo) : C.medio} /></View> : null)}<View style={{ flex: 1 }}><T t={18} peso="fuerte" lineas={1}>{titulo}</T>{detalle ? <T t={15} medio lineas={1}>{detalle}</T> : null}</View>{typeof derecha === 'string' ? <T t={15} medio>{derecha}</T> : derecha}</Pressable>;
}
/** Barra que se arrastra o se toca. */
export function Barra({ nombre, valor, min, max, paso, texto, alCambiar }: { nombre: string; valor: number; min: number; max: number; paso: number; texto: string; alCambiar: (v: number) => void }) {
  const C = useTema(), [w, sw] = React.useState(1), k = (valor - min) / (max - min), pon = (x: number) => alCambiar(Math.round((min + (Math.max(0, Math.min(1, x / w))) * (max - min)) / paso) * paso);
  return <View><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T peso="fuerte">{nombre}</T><T medio>{texto}</T></View><View accessibilityRole="adjustable" accessibilityLabel={nombre} accessibilityValue={{ text: texto }} onLayout={(e) => sw(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={(e) => pon(e.nativeEvent.locationX)} onResponderMove={(e) => pon(e.nativeEvent.locationX)} style={{ height: 46, justifyContent: 'center' }}><View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: C.apagado }}><View style={{ width: `${k * 100}%`, height: 6, borderRadius: 3, backgroundColor: C.accion }} /></View><View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(w - 28, k * w - 14)), width: 28, height: 28, borderRadius: 7, backgroundColor: C.tinta }} /></View></View>;
}
export const km = (m: number): string => (m >= 9950 ? `${Math.round(m / 1000)} km` : m >= 950 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
export const minutos = (s: number): string => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
export const hora = (ms: number): string => { const d = new Date(ms); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
