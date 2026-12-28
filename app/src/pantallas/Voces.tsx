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
import { CATALOGO, suceso } from '../nucleo/frases';
import { vuelve } from '../navega';
const ids = ['m100', 'cd4', 'larga', 'm50', 'ci2', 'cierra'], ejemplo = () => ({ piezas: ids.map((id) => ({ id, texto: CATALOGO[id]! })), clave: 'ejemplo', prioridad: 9 });
export function Voces() {
  const C = useTema(), a = useEstado((e) => e.ajustes), [mov, ponMov] = useState<VozMovil[]>([]), [suena, ponSuena] = useState<string | null>(null);
  useEffect(() => { void voces().then((v) => ponMov(v.sort((x, y) => Number(y.sinInternet) - Number(x.sinInternet) || Number(y.buena) - Number(x.buena)))).catch(() => {}); return () => { void calla(); }; }, []);
  const prueba = async (id: string, voz: typeof a.voz) => { const antes = estado().ajustes; ponSuena(id); ajusta({ voz, mudo: false }); await calla(); await di(ejemplo()).catch(() => {}); ajusta({ mudo: antes.mudo }); ponSuena((s) => (s === id ? null : s)); };
  const fila = ({ id, n, d, voz, on, final }: { id: string; n: string; d: string; voz: typeof a.voz; on: boolean; final?: boolean }) => <Fila titulo={n} detalle={d} final={final} alPulsar={() => void prueba(id, voz)} izquierda={<View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: on ? C.azul : C.apagado, alignItems: 'center', justifyContent: 'center' }}><Icono de={suena === id ? 'voz' : 'play'} color={on ? C.sobreAzul : undefined} /></View>} derecha={on ? <Icono de="ok" /> : null} />;
  return <Pagina titulo="Voces" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 34 }}><T t={17} medio>Toca una voz para oírla y elegirla.</T>
    {Object.entries(PAQUETES).map(([id, p]) => <React.Fragment key={id}>{fila({ id, n: p.nombre, d: `Copiloto, ${p.caracter}`, voz: { ...a.voz, paquete: id }, on: a.voz.paquete === id })}</React.Fragment>)}
    {fila({ id: 'movil', n: 'Voz del móvil', d: 'Gratis, incluida', voz: { paquete: null, movil: null }, on: !a.voz.paquete && !a.voz.movil, final: !mov.length })}
    {mov.slice(0, 8).map((v, k, l) => <React.Fragment key={v.id}>{fila({ id: v.id, n: v.nombre, d: v.sinInternet ? 'Del móvil, sin internet' : 'Del móvil, necesita internet', voz: { paquete: null, movil: v.id }, on: !a.voz.paquete && a.voz.movil === v.id, final: k === l.length - 1 })}</React.Fragment>)}
    <T peso="fuerte" style={{ marginTop: 24, marginBottom: 8 }}>Cantidad de notas</T><Selector valor={a.nivel} alCambiar={(nivel) => ajusta({ nivel })} valores={[['pocas', 'Pocas'], ['normal', 'Normal'], ['todas', 'Todas']]} />
    <T peso="fuerte" style={{ marginTop: 22, marginBottom: 8 }}>Carácter</T><Selector valor={a.caracter} alCambiar={(caracter) => { ajusta({ caracter }); void di(suceso('vamos', caracter, 0)).catch(() => {}); }} valores={[['serio', 'Serio'], ['animado', 'Animado'], ['gracioso', 'Gracioso']]} />
    <View style={{ marginTop: 24, gap: 10 }}><Barra nombre="Volumen" valor={a.volumen} min={0.2} max={1} paso={0.05} texto={`${Math.round(a.volumen * 100)} %`} alCambiar={(volumen) => ajusta({ volumen })} /><Barra nombre="Velocidad al hablar" valor={a.ritmo} min={0.8} max={1.4} paso={0.05} texto={a.ritmo < 0.97 ? 'Tranquila' : a.ritmo < 1.13 ? 'Normal' : 'Rápida'} alCambiar={(ritmo) => ajusta({ ritmo })} /></View>
    <Interruptor nombre="Bajar la música al hablar" valor={a.bajarMusica} alCambiar={(bajarMusica) => ajusta({ bajarMusica })} />
  </ScrollView></Pagina>;
}
