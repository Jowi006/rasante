import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Barra, Fila, Interruptor, Pagina, Selector, T } from '../ui/piezas';
import { useTema } from '../ui/tema';
import { ajusta, estado, useEstado } from '../estado/tienda';
import { calla, voces } from '../plataforma/voz';
import type { VozMovil } from '../plataforma/voz.tipos';
import { PAQUETES } from '../voces';
import { di } from '../estado/viaje';
import { broma, CATALOGO, suceso } from '../nucleo/frases';
import { vuelve } from '../navega';
const ids = ['m100', 'cd4', 'larga', 'm50', 'ci2', 'cierra'], ejemplo = () => ({ piezas: ids.map((id) => ({ id, texto: CATALOGO[id]! })), clave: 'ejemplo', prioridad: 9 });
/** Android ensena la misma voz varias veces (con y sin internet, y una «de idioma» que es otra repetida). Una de cada, solo de Espana y mejor la que no necesita internet. */
export function sinRepetidas(v: VozMovil[]): VozMovil[] {
  const orden = [...v].sort((x, y) => Number(y.sinInternet) - Number(x.sinInternet) || Number(y.buena) - Number(x.buena)), de = orden.filter((x) => !/^es[-_]/i.test(x.id) || /^es[-_]ES/i.test(x.id)), vistas = new Set<string>(), o: VozMovil[] = [];
  for (const x of de.length ? de : orden) { const c = x.id.replace(/[-_](local|network)$/i, ''); if (/[-_]language$/i.test(c) && de.length > 1 || vistas.has(c)) continue; vistas.add(c); o.push(x); } return o.map((x, k) => ({ ...x, nombre: /^Voz \d+/.test(x.nombre) ? `Voz del móvil ${k + 1}` : x.nombre }));
}
export function Voces() {
  const C = useTema(), a = useEstado((e) => e.ajustes), [mov, ponMov] = useState<VozMovil[]>([]), [suena, ponSuena] = useState<string | null>(null);
  useEffect(() => { void voces().then((v) => ponMov(sinRepetidas(v))).catch(() => {}); return () => { void calla(); }; }, []);
  const prueba = async (id: string, voz: typeof a.voz) => { const antes = estado().ajustes; ponSuena(id); ajusta({ voz, mudo: false }); await calla(); await di(ejemplo()).catch(() => {}); ajusta({ mudo: antes.mudo }); ponSuena((s) => (s === id ? null : s)); };
  const fila = ({ id, n, d, voz, on, final }: { id: string; n: string; d: string; voz: typeof a.voz; on: boolean; final?: boolean }) => <Fila titulo={n} detalle={d} final={final} alPulsar={() => void prueba(id, voz)} izquierda={<View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: on ? C.accion : C.apagado, alignItems: 'center', justifyContent: 'center' }}><Icono de={suena === id ? 'voz' : 'play'} color={on ? C.sobreAccion : undefined} /></View>} derecha={on ? <Icono de="ok" /> : null} />;
  return <Pagina titulo="Voces" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 34 }}><T t={17} medio>Toca una voz para oírla y elegirla.</T><T t={18} peso="fuerte" style={{ marginTop: 16 }}>Copilotos</T>
    {Object.entries(PAQUETES).map(([id, p]) => <React.Fragment key={id}>{fila({ id, n: p.nombre, d: p.caracter.charAt(0).toUpperCase() + p.caracter.slice(1), voz: { ...a.voz, paquete: id }, on: a.voz.paquete === id })}</React.Fragment>)}
    <T t={15} medio style={{ marginTop: 10 }}>Cantan las curvas y los desvíos. Los nombres de las calles los lee la voz del móvil.</T><T t={18} peso="fuerte" style={{ marginTop: 20 }}>Voces del móvil</T>
    {fila({ id: 'movil', n: 'La de siempre', d: 'La que tenga puesta el móvil', voz: { paquete: null, movil: null }, on: !a.voz.paquete && !a.voz.movil, final: !mov.length })}
    {mov.slice(0, 8).map((v, k, l) => <React.Fragment key={v.id}>{fila({ id: v.id, n: v.nombre, d: v.sinInternet ? 'Del móvil, sin internet' : 'Del móvil, necesita internet', voz: { paquete: null, movil: v.id }, on: !a.voz.paquete && a.voz.movil === v.id, final: k === l.length - 1 })}</React.Fragment>)}
    <T peso="fuerte" style={{ marginTop: 24, marginBottom: 8 }}>Cantidad de notas</T><Selector valor={a.nivel} alCambiar={(nivel) => ajusta({ nivel })} valores={[['pocas', 'Pocas'], ['normal', 'Normal'], ['todas', 'Todas']]} />
    <T peso="fuerte" style={{ marginTop: 22, marginBottom: 8 }}>Carácter</T><Selector valor={a.caracter} alCambiar={(caracter) => { ajusta({ caracter }); void di(suceso('vamos', caracter, 0)).catch(() => {}); }} valores={[['serio', 'Serio'], ['animado', 'Animado'], ['gracioso', 'Gracioso']]} />
    <View style={{ height: 14 }} /><Interruptor nombre="Bromas" detalle="En las rectas largas, cada varios minutos. También al avisar del límite." valor={a.bromas} alCambiar={(bromas) => { ajusta({ bromas }); if (bromas) void di(broma('recta', Math.floor(Date.now() / 1000))).catch(() => {}); }} />
    <View style={{ marginTop: 24, gap: 10 }}><Barra nombre="Volumen" valor={a.volumen} min={0.2} max={1} paso={0.05} texto={`${Math.round(a.volumen * 100)} %`} alCambiar={(volumen) => ajusta({ volumen })} /><Barra nombre="Velocidad al hablar" valor={a.ritmo} min={0.8} max={1.4} paso={0.05} texto={a.ritmo < 0.97 ? 'Tranquila' : a.ritmo < 1.13 ? 'Normal' : 'Rápida'} alCambiar={(ritmo) => ajusta({ ritmo })} /></View>
    <Interruptor nombre="Bajar la música al hablar" valor={a.bajarMusica} alCambiar={(bajarMusica) => ajusta({ bajarMusica })} />
  </ScrollView></Pagina>;
}
