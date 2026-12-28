import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform } from 'react-native';
import { FOTOGRAMAS, fotogramas } from '../coches';
import { anchoCoche } from './estiloMapa';
/** El coche mientras el mapa le sigue: quieto en su sitio de la pantalla, y lo que se desliza por debajo es el mapa. Asi no tiembla nunca. */
export const CocheFijo = React.memo(function CocheFijo({ juego, x, y, zoom, giro }: { juego: string; x: number; y: number; zoom: number; giro: number }) {
  const lado = 240, f = Math.round((((giro % 360) + 360) % 360) / (360 / FOTOGRAMAS)) % FOTOGRAMAS, fotos = fotogramas(juego), foto = fotos[f]!, t = useRef(new Animated.Value(anchoCoche(zoom) / 107)).current;
  useEffect(() => { Animated.timing(t, { toValue: anchoCoche(zoom) / 107, duration: 1500, easing: Easing.linear, useNativeDriver: Platform.OS !== 'web' }).start(); }, [zoom]);
  return <Animated.View testID="coche" pointerEvents="none" style={{ position: 'absolute', left: x - lado / 2, top: y - lado / 2, width: lado, height: lado, transform: [{ scale: t }] }}><Image source={typeof foto === 'string' ? { uri: foto } : foto} fadeDuration={0} style={{ width: lado, height: lado }} /></Animated.View>;
});
