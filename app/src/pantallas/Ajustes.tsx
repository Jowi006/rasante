import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Boton, Ficha, Fila, Interruptor, Pagina, Selector, T } from '../ui/piezas';
import { TIPOS, useTema } from '../ui/tema';
import { recta, type Dibujo } from '../ui/flecha';
import { ajusta, cambiaFavorito, useEstado } from '../estado/tienda';
import { ve, vuelve } from '../navega';
import { VERSION } from '../config';
import { irA } from './Inicio';
import type { Dureza } from '../nucleo/tipos';
export function Ajustes() {
  const a = useEstado((e) => e.ajustes);
  return <Pagina titulo="Ajustes" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 34 }}>
    <T peso="fuerte" style={{ marginTop: 6, marginBottom: 8 }}>Pantalla</T><Selector valor={a.noche} alCambiar={(noche) => ajusta({ noche })} valores={[['auto', 'Automática'], ['dia', 'De día'], ['noche', 'De noche']]} />
    <View style={{ height: 10 }} /><Interruptor nombre="Estilo rally" detalle="Canta las curvas con su número. Sin él, guía como un navegador normal." valor={a.rally} alCambiar={(rally) => ajusta({ rally })} /><Interruptor nombre="Semáforo al salir" detalle="Tres pitidos con el coche parado" valor={a.semaforo} alCambiar={(semaforo) => ajusta({ semaforo })} /><Interruptor nombre="Avisar al pasar el límite" detalle="Un aviso suave, sin repetirlo" valor={a.avisoLimite} alCambiar={(avisoLimite) => ajusta({ avisoLimite })} /><Interruptor nombre="Color según el límite" detalle="Verde si vas bien, naranja si lo pasas un poco y rojo si te pasas" valor={a.colores} alCambiar={(colores) => ajusta({ colores })} /><Interruptor nombre="Viento a los lados" detalle="Para notar que vas rápido, desde 60 km/h" valor={a.viento} alCambiar={(viento) => ajusta({ viento })} /><Interruptor nombre="Norte siempre arriba" valor={a.norteArriba} alCambiar={(norteArriba) => ajusta({ norteArriba })} />
    <Fila titulo="Qué significa cada nota" alPulsar={() => ve({ p: 'notas' })} derecha={<Icono de="sigue" />} /><Fila titulo="De dónde salen los mapas" alPulsar={() => ve({ p: 'licencias' })} derecha={<Icono de="sigue" />} final /><T t={15} medio style={{ marginTop: 16 }}>Rasante {VERSION}. Tus sitios y tus viajes se guardan solo en este móvil.</T>
  </ScrollView></Pagina>;
}
const arco = (g: number): Dibujo => { const p: [number, number][] = [[50, 88]]; let h = -90; const n = 18, L = 92; for (let k = 0; k <= n + 8; k++) { if (k > 4 && k <= n + 4) h += g / n; const a = (h * Math.PI) / 180, u = p[p.length - 1]!; p.push([u[0] + (Math.cos(a) * L) / (n + 8), u[1] + (Math.sin(a) * L) / (n + 8)]); } const X = p.map((q) => q[0]), Y = p.map((q) => q[1]), dx = 50 - (Math.max(...X) + Math.min(...X)) / 2, dy = 50 - (Math.max(...Y) + Math.min(...Y)) / 2, q = p.map(([x, y]) => [x + dx, y + dy]), z = q[q.length - 1]!, a = (h * Math.PI) / 180, k = (b: number) => `${(z[0]! + Math.cos(a + b) * 19.7).toFixed(1)} ${(z[1]! + Math.sin(a + b) * 19.7).toFixed(1)}`; return { linea: 'M' + q.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join('L'), punta: `M${k(2.356)}L${z[0]!.toFixed(1)} ${z[1]!.toFixed(1)}L${k(-2.356)}` }; };
export function Notas() {
  const C = useTema(), N: [Dureza, number, string][] = [[1, 165, 'Muy cerrada. Una horquilla es la más cerrada de todas'], [2, 110, 'Muy marcada'], [3, 80, 'Cerrada'], [4, 58, 'Media'], [5, 36, 'Suave'], [6, 20, 'Casi recta']], P: [string, string][] = [['Larga, corta', 'cuánto dura la curva'], ['Cierra', 'se va haciendo más cerrada'], ['Abre', 'se va haciendo más suave'], ['Cien, doscientos', 'los metros que faltan'], ['Y', 'la siguiente va pegada']];
  return <Pagina titulo="Las notas" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
    {N.map(([n, g, t]) => <View key={n} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 70, borderBottomWidth: 1, borderColor: C.linea }}><Ficha t={54} dibujo={arco(n % 2 ? g : -g)} dureza={n} /><T t={25} peso="fuerte" style={{ width: 20 }}>{n}</T><T t={18} style={{ flex: 1 }}>{t}</T></View>)}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 74 }}><Ficha t={54} dibujo={recta(-88)} fondo="#1f2d3a" tinta="#fff" /><T t={18} style={{ flex: 1 }}>En tarjeta azul: un desvío. Hay que girar para llegar.</T></View>
    <View style={{ backgroundColor: C.aviso, borderRadius: 14, padding: 16, marginTop: 6 }}><T t={17}>El número describe la forma de la curva, no la velocidad a la que tomarla. Mandan siempre las señales.</T></View>
    <T t={19} peso="fuerte" style={{ marginTop: 24, marginBottom: 4 }}>Las palabras</T>{P.map(([a, b]) => <View key={a} style={{ flexDirection: 'row', gap: 12, paddingVertical: 8 }}><T t={17} peso="fuerte" style={{ width: 138 }}>{a}</T><T t={17} style={{ flex: 1 }}>{b}</T></View>)}
    <View style={{ backgroundColor: C.papel, borderRadius: 14, padding: 16, marginTop: 14, gap: 6 }}><T t={17} peso="fuerte">«Cien. Derecha cuatro, larga e izquierda dos, cierra.»</T><T t={17} medio>A cien metros, curva media y larga a la derecha. Pegada, otra muy marcada a la izquierda que se va cerrando.</T></View>
  </ScrollView></Pagina>;
}
export function Favoritos() {
  const C = useTema(), f = useEstado((e) => e.favoritos), casa = useEstado((e) => e.casa), trabajo = useEstado((e) => e.trabajo);
  return <Pagina titulo="Favoritos" alVolver={vuelve} pie={<Boton icono="mas" alPulsar={() => ve({ p: 'buscar', para: 'favorito' })}>Añadir un sitio</Boton>}><ScrollView showsVerticalScrollIndicator={false}>
    <Fila icono="casa" fondo={C.bruma} titulo="Casa" detalle={casa ? casa.nombre : 'Sin poner'} alPulsar={() => (casa ? irA(casa) : ve({ p: 'buscar', para: 'casa' }))} derecha={cambia({ f: () => ve({ p: 'buscar', para: 'casa' }) })} /><Fila icono="curro" fondo={C.salvia} titulo="Trabajo" detalle={trabajo ? trabajo.nombre : 'Sin poner'} alPulsar={() => (trabajo ? irA(trabajo) : ve({ p: 'buscar', para: 'trabajo' }))} derecha={cambia({ f: () => ve({ p: 'buscar', para: 'trabajo' }) })} />
    {f.map((s, k) => <Fila key={`${s.punto}`} icono={TIPOS[s.tipo]?.icono ?? 'estrella'} fondo={TIPOS[s.tipo]?.[C.noche ? 'noche' : 'dia'] ?? C.apagado} titulo={s.nombre} detalle={s.detalle} alPulsar={() => irA(s)} final={k === f.length - 1} derecha={<Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${s.nombre}`} hitSlop={8} onPress={() => cambiaFavorito(s)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icono de="basura" color={C.medio} /></Pressable>} />)}{f.length ? null : <T t={17} medio style={{ marginTop: 18 }}>Guarda aquí los sitios a los que vas a menudo.</T>}
  </ScrollView></Pagina>;
}
const cambia = ({ f }: { f: () => void }) => <Pressable accessibilityRole="button" onPress={f} hitSlop={8} style={{ height: 48, justifyContent: 'center' }}><T t={16} peso="media">Cambiar</T></Pressable>;
export function Licencias() {
  const L: [string, string][] = [['Mapa, rutas y lugares', '© colaboradores de OpenStreetMap, con licencia ODbL. openstreetmap.org/copyright'], ['Portales', 'Obra derivada de CartoCiudad 2026, CC-BY 4.0, scne.es. Solo en las zonas que lo digan.'], ['Negocios', 'Overture Maps Foundation, overturemaps.org. Meta, Microsoft, Foursquare y otras fuentes, con licencias CDLA Permissive 2.0, Apache 2.0 y CC0.'], ['Cálculo de rutas', 'Valhalla, licencia MIT.'], ['Dibujo del mapa', 'MapLibre, licencia BSD.'], ['Voces de copiloto', 'Bruno e Irene: corpus Sharvard en español, Universidad de Edimburgo, CC BY 3.0. Dani: davefx, OHF-Voice, CC0. Nora, Álex y Tomás: Kokoro-82M, licencia Apache 2.0. Modificadas para Rasante.'], ['Letra', 'Overpass, de Red Hat, licencia SIL OFL 1.1.'], ['Coches, iconos y sonidos de serie', 'Hechos para Rasante.']];
  return <Pagina titulo="De dónde salen" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false}>{L.map(([a, b]) => <View key={a} style={{ paddingVertical: 11 }}><T t={18} peso="fuerte">{a}</T><T t={16} medio>{b}</T></View>)}</ScrollView></Pagina>;
}
