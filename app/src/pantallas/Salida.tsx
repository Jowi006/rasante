import React, { useEffect, useRef, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Boton, T } from '../ui/piezas';
import { SALIDA } from '../ui/tema';
import { FIN_SALIDA, PASOS, hayQueEnsenarlo, sePuedeSalir, type PasoSalida } from '../nucleo/semaforo';
import { estado, useEstado, type Sitio } from '../estado/tienda';
import { empieza } from '../estado/viaje';
import type { Opcion } from '../nucleo/planifica';
import { suena } from '../plataforma/voz';
import { cambia, inicio } from '../navega';
export interface Pendiente { destino: Sitio; paradas: Sitio[]; opcion: Opcion; prueba: boolean }
let P: Pendiente | null = null; export const prepara = (p: Pendiente) => { P = p; };
/** El semaforo. Solo cuenta con el coche parado; se puede saltar y se puede quitar en Ajustes. */
export function Salida() {
  const i = useSafeAreaInsets(), { width: w, height: h } = useWindowDimensions(), ancho = w > h, v = useEstado((e) => e.aqui?.velocidad ?? null), quieto = sePuedeSalir(P?.prueba ? 0 : v), [paso, ponPaso] = useState<PasoSalida>(PASOS[0]!), hecho = useRef(false);
  const sale = async () => { if (hecho.current || !P) return; hecho.current = true; const p = P; try { await empieza(p); cambia({ p: 'conducir' }); } catch (e) { console.log('salida', e); inicio(); } };
  useEffect(() => { if (!hayQueEnsenarlo(estado().ajustes.semaforo, false)) { void sale(); return; } if (!quieto) { ponPaso(PASOS[0]!); return; } const t = PASOS.map((p) => setTimeout(() => { ponPaso(p); if (p.pitido) void suena(p.pitido === 'agudo' ? 'salida' : 'pitido', estado().ajustes.volumen).catch(() => {}); }, p.ms)); t.push(setTimeout(() => void sale(), FIN_SALIDA)); return () => t.forEach(clearTimeout); }, [quieto]);
  const S = SALIDA, verde = paso.luz === 'verde', tinta = verde ? S.tintaVerde : S.tintaRojo, luz = Math.min(ancho ? h * 0.52 : w * 0.65, 300), texto = !quieto ? 'Para el coche para salir' : verde ? 'Buen viaje' : ['Tres pitidos y salimos', 'Primer pitido', 'Segundo pitido de tres'][paso.dados]!;
  return <View style={{ flex: 1, backgroundColor: verde ? S.verde : S.rojo, paddingTop: i.top + 20, paddingBottom: i.bottom + 16, paddingHorizontal: 22 }}>
    <View style={{ flex: 1, flexDirection: ancho ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: ancho ? 70 : 56 }}>{!ancho ? <T t={30} peso="fuerte" color={tinta}>{verde ? 'Adelante' : 'Preparado'}</T> : null}<View accessibilityLabel={verde ? 'Semáforo en verde' : 'Semáforo en rojo'} style={{ width: luz, height: luz, borderRadius: luz / 2, backgroundColor: verde ? S.luzVerde : S.luzRoja }} />
      <View style={{ alignItems: 'center', gap: 20, minWidth: 260 }}>{ancho ? <T t={30} peso="fuerte" color={tinta}>{verde ? 'Adelante' : 'Preparado'}</T> : null}<View style={{ flexDirection: 'row', gap: 14 }}>{[1, 2, 3].map((n) => <View key={n} style={{ width: 46, height: 7, borderRadius: 4, backgroundColor: tinta, opacity: paso.dados >= n ? 1 : 0.2 }} />)}</View><T t={19} color={tinta}>{texto}</T></View></View>
    <Boton color={[verde ? S.botonVerde : S.botonRojo, tinta]} alPulsar={() => void sale()}>Saltar</Boton></View>;
}
