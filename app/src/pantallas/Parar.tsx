import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Boton, T, km } from '../ui/piezas';
import { TIPOS, sobre, useTema } from '../ui/tema';
import { buscaDescanso, paraEn } from '../estado/viaje';
import { surtidor, usePrecios } from '../estado/precios';
import type { Descanso } from '../nucleo/parar';
import { euros } from '../nucleo/precios';
import { sitio } from './Buscar';
/** Tres sitios que vienen por delante. Un toque y la ruta pasa por alli. Nada que escribir. */
export function Parar({ titulo, alCerrar }: { titulo: string; alCerrar: () => void }) {
  const C = useTema(), P = usePrecios(), [l, ponL] = useState<Descanso[] | null>(null);
  useEffect(() => { let vivo = true; void buscaDescanso().catch((e) => { console.log('parar', String(e)); return []; }).then((x) => { if (vivo) ponL(x); }); return () => { vivo = false; }; }, []);
  return <View style={{ gap: 10 }}><T t={24} peso="fuerte">{titulo}</T>
    {!l ? <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', height: 64 }}><ActivityIndicator color={C.medio} /><T medio>Buscando sitios en tu camino</T></View> : l.length ? l.map((x) => { const s = x.lugar.tipo === 'gasolinera' ? surtidor(P, x.lugar.punto) : null, f = TIPOS[x.lugar.tipo]?.dia ?? C.casa, min = Math.round(x.retraso / 60);
      return <Pressable key={x.lugar.clave} accessibilityRole="button" accessibilityLabel={`Parar en ${x.lugar.nombre}`} onPress={() => { paraEn(sitio(x.lugar)); alCerrar(); }} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, borderRadius: 7, backgroundColor: C.papel, paddingHorizontal: 12, opacity: pressed ? 0.7 : 1 })}><View style={{ width: 46, height: 46, borderRadius: 7, backgroundColor: f, alignItems: 'center', justifyContent: 'center' }}><Icono de={TIPOS[x.lugar.tipo]?.icono ?? 'meta'} color={sobre(f)} /></View><View style={{ flex: 1 }}><T t={18} peso="fuerte" lineas={1}>{x.lugar.nombre}</T><T t={15} medio lineas={1}>{[`en ${km(x.falta)}`, min ? `${min} min más` : 'de paso', s?.abierta === false ? 'cerrada ahora' : s?.euros ? euros(s.euros) : ''].filter(Boolean).join(', ')}</T></View></Pressable>; })
      : <T t={17} medio>No veo ningún sitio cerca de tu camino. Prueba más adelante.</T>}
    <Boton tono="suave" alPulsar={alCerrar}>Ahora no</Boton></View>;
}
