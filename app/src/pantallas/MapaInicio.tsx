import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icono, Logo } from '../ui/Icono';
import { Boton, Redondo, T, km } from '../ui/piezas';
import { TIPOS, sobre, useTema } from '../ui/tema';
import { Mapa } from '../ui/Mapa';
import type { Camara, Vista } from '../ui/Mapa.tipos';
import { useEstilo } from '../ui/mapaComun';
import { useEstado, type Sitio } from '../estado/tienda';
import { cambia, ve } from '../navega';
import { juegoDe } from '../coches';
import { metros } from '../nucleo/geo';
import { enCaja, nombreDe, type Lugar } from '../nucleo/busqueda';
import { pidePrecios, surtidor, usePrecios } from '../estado/precios';
import { euros } from '../nucleo/precios';
import { guardaPara, sitio, type Para } from './Buscar';
const PIDE: Record<Para, [string, string]> = { casa: ['Toca dónde está tu casa', 'Esta es mi casa'], trabajo: ['Toca dónde trabajas', 'Trabajo aquí'], parada: ['Toca dónde quieres parar', 'Parar aquí'], favorito: ['Toca el sitio', 'Guardar en favoritos'] };
// La mitad de arriba del inicio: un mapa para elegir a donde ir. Se toca un negocio, o cualquier otro punto, y sale «Ir aqui».
const FILTROS: [string, string, string, string[]][] = [['todo', 'Todo', 'mapa', []], ['tienda', 'Tiendas', 'tienda', ['tienda']], ['gasolinera', 'Gasolineras', 'gas', ['gasolinera', 'carga']], ['comida', 'Comer', 'comida', ['comida']], ['empresa', 'Empresas', 'curro', ['empresa', 'fabrica']], ['salud', 'Salud', 'salud', ['salud']], ['aparcamiento', 'Aparcar', 'parking', ['aparcamiento']], ['dormir', 'Dormir', 'cama', ['dormir']]];
const EN_MARCHA = 2.5, VITORIA: [number, number] = [42.8466, -2.6726];
let recuerdo: { centro: [number, number]; zoom: number } | null = null;   // al volver al inicio, el mapa sigue donde se dejo
export function MapaInicio({ grande, alCambiar, para, titulo }: { grande: boolean; alCambiar?: () => void; para?: Para; titulo?: string }) {
  const C = useTema(), i = useSafeAreaInsets(), aqui = useEstado((e) => e.aqui), zonas = useEstado((e) => e.zonas), coche = useEstado((e) => e.ajustes.coche), [filtro, ponFiltro] = useState(para === 'trabajo' ? 'empresa' : 'todo'), [vista, ponVista] = useState<Vista | null>(null), [lugares, ponLugares] = useState<(Lugar & { importancia: number })[]>([]), [elegido, ponElegido] = useState<{ s: Sitio; tipo: string } | null>(null), [suelto, ponSuelto] = useState(!!recuerdo), [acompanante, ponAcomp] = useState(false), turno = useRef(0), toque = useRef(0), espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const marcha = (aqui?.velocidad ?? 0) > EN_MARCHA && !acompanante, estilo = useEstilo(vista ? [Math.round(vista.centro[1] * 2) / 2, Math.round(vista.centro[0] * 2) / 2] : aqui?.punto ?? null, false, true), bases = useMemo(() => zonas.map((z) => z.base), [zonas]);
  const [camara, ponCamara] = useState<Camara>(() => { const c = zonas[0]?.info.caja, p = aqui?.punto ?? (c ? [(c[1] + c[3]) / 2, (c[0] + c[2]) / 2] as [number, number] : VITORIA); return recuerdo ? { ...recuerdo } : { centro: [p[1], p[0]], zoom: aqui ? 15.2 : 11 }; });
  // sigue a la persona mientras no mueva el mapa ella
  useEffect(() => { if (aqui && !suelto) ponCamara({ centro: [aqui.punto[1], aqui.punto[0]], zoom: 15.2, ms: 700 }); }, [aqui?.punto[0], aqui?.punto[1], suelto]);
  const alMoverse = (v: Vista) => { recuerdo = suelto ? { centro: v.centro, zoom: v.zoom } : null; if (espera.current) clearTimeout(espera.current); espera.current = setTimeout(() => ponVista(v), 120); };
  useEffect(() => () => { if (espera.current) clearTimeout(espera.current); }, []);
  useEffect(() => {
    if (!vista) return; const yo = ++turno.current, tipos = FILTROS.find((f) => f[0] === filtro)![3], z = vista.zoom, importancia = tipos.length ? 9 : z >= 14.6 ? 9 : z >= 13 ? 4 : 2; if (z < (tipos.length ? 10 : 11)) { ponLugares([]); return; }
    const cerca = bases.filter((_, k) => { const c = zonas[k]!.info.caja, v = vista.caja; return v[0] < c[2] && v[2] > c[0] && v[1] < c[3] && v[3] > c[1]; });
    void enCaja(cerca, vista.caja, tipos, { importancia, maximo: tipos.length || z >= 16 ? 400 : 130 }).then((l) => { if (yo === turno.current) ponLugares(l); }).catch((e) => console.log('mapa', e));
  }, [vista, filtro, bases]);
  const dibujo = useMemo<GeoJSON.FeatureCollection>(() => ({ type: 'FeatureCollection', features: lugares.map((l) => ({ type: 'Feature', properties: { k: l.tipo, n: l.nombre, r: l.importancia }, geometry: { type: 'Point', coordinates: [l.punto[1], l.punto[0]] } })) }), [lugares]);
  const toca = async (lon: number, lat: number) => {
    const z = vista?.zoom ?? 15, porPunto = (78271.5 * Math.cos((lat * Math.PI) / 180)) / 2 ** z; let mejor: Lugar | null = null, d = 30 * porPunto; for (const l of lugares) { const x = metros([lat, lon], l.punto); if (x < d) { d = x; mejor = l; } }
    // el sitio elegido se pone en el hueco libre, para que la ficha no lo tape
    const yo = ++toque.current, donde = mejor?.punto ?? [lat, lon]; ponSuelto(true); ponCamara({ centro: [donde[1]!, donde[0]!], zoom: z, ms: 350, margen: { arriba: i.top + 112, abajo: 172 } }); if (mejor) { ponElegido({ s: sitio(mejor), tipo: mejor.tipo }); return; }
    ponElegido({ s: { nombre: 'Punto en el mapa', detalle: '', punto: [lat, lon], tipo: 'portal' }, tipo: 'portal' }); const n = await nombreDe(bases, [lat, lon]).catch(() => null); if (n && yo === toque.current) ponElegido({ s: { ...n, punto: [lat, lon], tipo: 'portal' }, tipo: 'portal' });
  };
  const P = usePrecios(), gas = elegido?.tipo === 'gasolinera' ? surtidor(P, elegido.s.punto) : null; useEffect(() => { if (filtro === 'gasolinera' || elegido?.tipo === 'gasolinera') void pidePrecios(); }, [filtro, elegido]);
  const e = elegido, T0 = e ? TIPOS[e.tipo] : null, fondoTipo = T0?.[C.noche ? 'noche' : 'dia'] ?? C.casa;
  return <View style={{ flex: 1, overflow: 'hidden' }}>
    <Mapa estilo={estilo} noche={C.noche} camara={camara} sitios={dibujo} elegido={e ? [e.s.punto[1], e.s.punto[0]] : null} coche={aqui ? { lon: aqui.punto[1], lat: aqui.punto[0], rumbo: 0, juego: juegoDe(coche.modelo, coche.color) } : null} alTocar={(x, y) => void toca(x, y)} alMoverse={alMoverse} alMoverADedo={() => ponSuelto(true)} />
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: i.top + 8 }}>
      <Pressable accessibilityRole="search" accessibilityLabel={para ? 'Buscar escribiendo' : 'Buscar destino'} onPress={() => (para ? cambia({ p: 'buscar', para, titulo }) : ve({ p: 'buscar' }))} style={{ marginHorizontal: 14, height: 58, borderRadius: 7, backgroundColor: C.papel, borderWidth: 1, borderColor: C.linea, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 13 }}><Logo t={32} /><T t={19} medio lineas={1} style={{ flex: 1, marginTop: 3 }}>{para ? titulo ?? PIDE[para][0] : 'Buscar destino'}</T><Icono de={para ? 'atras' : 'lupa'} /></Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }} contentContainerStyle={{ gap: 7, paddingHorizontal: 14 }}>{FILTROS.map(([id, n, icono]) => <Pressable key={id} accessibilityRole="radio" accessibilityLabel={n} accessibilityState={{ selected: id === filtro }} onPress={() => ponFiltro(id)} hitSlop={{ top: 4, bottom: 4 }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 12, gap: 6, flexDirection: 'row', alignItems: 'center', backgroundColor: id === filtro ? C.tinta : C.papel, borderWidth: 1, borderColor: id === filtro ? C.tinta : C.linea }}><Icono de={icono} t={19} color={id === filtro ? C.fondo : C.medio} /><T t={15} color={id === filtro ? C.fondo : C.tinta} style={{ marginTop: 2 }}>{n}</T></Pressable>)}</ScrollView></View>
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: grande ? i.bottom + 12 : 12, gap: 10 }}>
      <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}><T t={11} medio>© OpenStreetMap</T><View style={{ flexDirection: 'row', gap: 10 }}>{suelto && aqui ? <Redondo icono="centro" nombre="Volver a mi posición" alPulsar={() => { recuerdo = null; ponSuelto(false); }} style={{ width: 48, height: 48 }} /> : null}{alCambiar ? <Redondo icono={grande ? 'achica' : 'agranda'} nombre={grande ? 'Mapa más pequeño' : 'Mapa más grande'} alPulsar={alCambiar} style={{ width: 48, height: 48 }} /> : null}</View></View>
      {e ? <View style={{ backgroundColor: C.papel, borderRadius: 9, padding: 12, gap: 10, borderWidth: 1, borderColor: C.linea }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ width: 44, height: 44, borderRadius: 7, backgroundColor: fondoTipo, alignItems: 'center', justifyContent: 'center' }}><Icono de={T0?.icono ?? 'meta'} t={24} color={sobre(fondoTipo)} /></View><View style={{ flex: 1 }}><T t={18} peso="fuerte" lineas={1}>{e.s.nombre}</T><T t={15} medio lineas={1}>{[gas?.abierta === false ? 'Cerrada ahora' : '', gas?.euros ? euros(gas.euros) : '', e.s.detalle, aqui ? `a ${km(metros(aqui.punto, e.s.punto))}` : ''].filter(Boolean).join(', ')}</T></View><Pressable accessibilityRole="button" accessibilityLabel="Quitar" hitSlop={10} onPress={() => { toque.current++; ponElegido(null); }} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icono de="equis" color={C.medio} /></Pressable></View>
        {marcha ? <Boton tono="suave" alto={50} alPulsar={() => ponAcomp(true)}>Soy el acompañante</Boton> : <Boton alto={50} alPulsar={() => (para ? guardaPara(para, e.s) : ve({ p: 'rutas', destino: e.s, paradas: [] }))}>{para ? PIDE[para][1] : 'Ir aquí'}</Boton>}</View> : null}
    </View>
  </View>;
}

