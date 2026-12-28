import React, { useEffect, useMemo } from 'react';
import { Animated, Easing, Platform, View } from 'react-native';
// Rafagas a los dos lados del mapa. Salen a partir de 60 km/h, crecen hasta 120 y ahi se quedan: sirven para notar que se va rapido, no para premiarlo.
const NATIVO = Platform.OS !== 'web', POR_LADO = 10;
const Rafaga = React.memo(function Rafaga({ i, izq, alto, ms, color, fuerza }: { i: number; izq: boolean; alto: number; ms: number; color: string; fuerza: number }) {
  const t = useMemo(() => new Animated.Value(0), []), s = izq ? 1 : -1, sitio = ((i * 0.618) % 1), y0 = alto * (0.02 + sitio * 0.42), dentro = 30 + ((i * 37) % 46);
  useEffect(() => { t.setValue(0); const a = Animated.sequence([Animated.delay((ms * i) / POR_LADO), Animated.loop(Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.in(Easing.quad), useNativeDriver: NATIVO }))]); a.start(); return () => a.stop(); }, [ms]);
  return <Animated.View style={{ position: 'absolute', top: 0, [izq ? 'left' : 'right']: 0, width: 4.5, height: 104, borderRadius: 2, backgroundColor: color, opacity: t.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 0.45 + fuerza * 0.45, 0.45 + fuerza * 0.45, 0] }), transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [s * dentro, s * -8] }) }, { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [y0, y0 + alto * 0.5] }) }, { rotate: `${s * 9}deg` }, { scaleY: t.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.9 + fuerza * 0.7] }) }] }} />;
});
export const Viento = React.memo(function Viento({ fuerza, color, arriba, alto }: { fuerza: number; color: string; arriba: number; alto: number }) {
  const n = Math.ceil(fuerza * 4); if (!n || alto < 120) return null; const cuantas = 2 + n * 2, ms = 1500 - n * 230;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: arriba, height: alto, overflow: 'hidden' }}>{[true, false].map((izq) => Array.from({ length: cuantas }, (_, i) => <Rafaga key={`${izq}${i}`} i={i} izq={izq} alto={alto} ms={ms} color={color} fuerza={n / 4} />))}</View>;
});
