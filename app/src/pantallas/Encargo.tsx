import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Boton, Fila, Pagina, T } from '../ui/piezas';
import { LETRA, TIPOS, sobre, useTema } from '../ui/tema';
import { entiende, resuelve, titulo, type Encargo as Pedido, type Guardado, type Plan, type Punto } from '../nucleo/encargo';
import { viajeDicho } from '../nucleo/frases';
import { ajusta, cambiaFavorito, estado, pon, useEstado } from '../estado/tienda';
import { di } from '../estado/viaje';
import { dejaDeOir, escucha, hayDictado } from '../plataforma/dictado';
import { motor } from '../plataforma/motor';
import { cambia, ve, vuelve } from '../navega';
import { precioDicho } from '../nucleo/precios';
import { cerrada, pidePrecios, precios, preciosGuardados } from '../estado/precios';
import { alElegirParada, detalle } from './Buscar';
const EN_MARCHA = 2.5, EJEMPLOS = ['Quiero ir a Murgia, pero antes pasa por la gasolinera', 'Busca la gasolinera con el diésel más barato', 'Restaurante cercano con buena carne', 'Quiero comprar una tienda de campaña', 'Vamos a comer a Laguardia y luego a casa de mi tío'];
// Mientras se busca un sitio que falta se cambia de pantalla: lo entendido se guarda aqui.
let memoria: { texto: string; pedido: Pedido; plan: Plan } | null = null;
const evita = { peajes: 'peajes', autopistas: 'autopistas', ferris: 'ferris', tierra: 'caminos de tierra' };
const claro = (p: Punto) => !!p.sitio && !p.duda;
/** «Quiero ir a Murgia pero antes…»: se dice o se escribe entero y sale la ruta hecha. Si algo no esta claro, lo pregunta. */
export function Encargo({ texto: primero, oir, sigue }: { texto?: string; oir?: boolean; sigue?: boolean }) {
  const C = useTema(), [t, ponT] = useState(primero ?? (sigue ? memoria?.texto ?? '' : '')), [plan, ponPlan] = useState<Plan | null>(sigue ? memoria?.plan ?? null : null), [fase, ponFase] = useState<'' | 'oye' | 'piensa'>(''), [error, ponError] = useState(''), [acompanante, ponAcomp] = useState(false), aqui = useEstado((e) => e.aqui), marcha = (aqui?.velocidad ?? 0) > EN_MARCHA && !acompanante, vivo = useRef(true), turno = useRef(0);
  useEffect(() => { vivo.current = true; if (!sigue) memoria = null; if (primero) void hace(primero, false); else if (oir) void dicta(); return () => { vivo.current = false; dejaDeOir(); }; }, []);
  const sale = (p: Plan, pedido: Pedido, hablado: boolean) => {
    const s = p.destino!.sitio!, paradas = p.paradas.map((x) => x.sitio!); if (pedido.evitar.length) ajusta({ evitar: { ...estado().ajustes.evitar, ...Object.fromEntries(pedido.evitar.map((k) => [k, true])) } });
    if (hablado) void di(viajeDicho(s.nombre, paradas.map((x) => x.nombre))).catch(() => {}); memoria = null; cambia({ p: 'rutas', destino: s, paradas, ...(pedido.estilo ? { estilo: pedido.estilo } : {}) });
  };
  const hace = async (frase: string, hablado: boolean) => {
    const yo = ++turno.current; Keyboard.dismiss(); ponError(''); ponPlan(null); const e = estado(), pedido = entiende(frase); if (!pedido.destino && pedido.paradas.length) pedido.destino = pedido.paradas.pop()!;
    if (!pedido.destino) { ponError('No te he entendido. Prueba con una frase como las de abajo.'); return; } if (!e.zonas.length) { ponError('Falta un mapa. Descarga tu comunidad en Mapas.'); return; } if (!e.aqui) { ponError('Todavía no sé dónde estás. Espera unos segundos y prueba otra vez.'); return; }
    ponFase('piensa'); if (/gasolinera más barata/.test([pedido.destino, ...pedido.paradas].join())) await Promise.race([pidePrecios(), new Promise((k) => setTimeout(k, 15000))]); else await preciosGuardados();
    try { const p = await resuelve({ bases: e.zonas.map((z) => z.base), motor, aqui: e.aqui.punto, evitar: e.ajustes.evitar, casa: e.casa, trabajo: e.trabajo, favoritos: e.favoritos, recientes: e.recientes, cerrado: cerrada, precio: (q, c) => precioDicho(precios(), q, c, e.ajustes.combustible) }, pedido, detalle); if (!vivo.current || yo !== turno.current) return; memoria = { texto: frase, pedido, plan: p }; ponFase(''); if (p.destino && [...p.paradas, p.destino].every((x) => claro(x) && !x.otras)) sale(p, pedido, hablado); else ponPlan(p); }
    catch (x) { console.log('encargo', x); if (vivo.current && yo === turno.current) { ponFase(''); ponError('No he podido preparar el viaje. Prueba otra vez.'); } }
  };
  const dicta = async () => { ponFase('oye'); ponError(''); ponPlan(null); ponT(''); try { const x = await escucha((y) => { if (vivo.current) ponT(y); }); if (!vivo.current) return; ponFase(''); if (x) { ponT(x); void hace(x, true); } else ponError('No te he oído. Prueba otra vez.'); } catch { if (vivo.current) { ponFase(''); ponError('No puedo oírte. Mira que Rasante tenga permiso de micrófono y que haya internet, o escríbelo.'); } } };
  const pone = (k: number, s: Guardado | null, resto?: Partial<Punto>) => { if (!memoria) return; const p = memoria.plan, x: Punto = { dicho: (k < p.paradas.length ? p.paradas[k]! : p.destino!).dicho, sitio: s, ...resto }, n: Plan = k < p.paradas.length ? { ...p, paradas: s ? p.paradas.map((y, j) => (j === k ? x : y)) : p.paradas.filter((_, j) => j !== k) } : { ...p, destino: x }; memoria = { ...memoria, plan: n }; ponPlan(n); };
  const busca = (k: number, x: Punto) => {
    alElegirParada((s) => {
      let y: Guardado = s; if (x.falta === 'casa') pon({ casa: s }); else if (x.falta === 'trabajo') pon({ trabajo: s }); else if (x.falta === 'guardar') { y = { ...s, nombre: titulo(x.dicho), detalle: [s.nombre, s.detalle].filter(Boolean).join(', '), propio: true }; cambiaFavorito(y); }
      pone(k, y); cambia({ p: 'encargo', sigue: true });
    }); ve({ p: 'buscar', para: 'parada', titulo: x.falta === 'casa' ? '¿Dónde está tu casa?' : x.falta === 'trabajo' ? '¿Dónde trabajas?' : `¿Dónde está «${x.dicho}»?` });
  };
  const PREGUNTA = { casa: 'Todavía no me has dicho dónde vives', trabajo: 'Todavía no me has dicho dónde trabajas', guardar: 'No sé dónde está. Dímelo una vez y me acuerdo', buscar: 'No lo encuentro en tus mapas', mapa: 'Está fuera de los mapas que tienes' };
  const fila = (x: Punto, k: number, ultimo: boolean) => {
    const s = x.sitio, tipo = s ? TIPOS[s.tipo] : null, fondo = s ? tipo?.[C.noche ? 'noche' : 'dia'] ?? C.casa : C.aviso;
    return <View key={`${k}-${x.dicho}`} style={{ backgroundColor: C.papel, borderRadius: 7, paddingHorizontal: 12, paddingBottom: claro(x) && !x.otras ? 0 : 12, borderWidth: 2, borderColor: claro(x) ? C.papel : C.aviso }}>
      <Fila final icono={s ? tipo?.icono ?? 'meta' : 'meta'} fondo={fondo} titulo={s ? s.nombre : titulo(x.dicho)} detalle={s ? s.detalle : undefined} derecha={!ultimo ? <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${x.dicho}`} hitSlop={8} onPress={() => pone(k, null)} style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icono de="equis" color={C.medio} /></Pressable> : <Icono de="meta" color={C.medio} />} />
      {s && x.nota ? <T t={15} medio>{x.nota}</T> : null}
      {s && x.otras?.length ? <View style={{ marginTop: 8 }}><T t={15} peso="fuerte">O también</T>{x.otras.map((o) => <Pressable key={`${o.nombre}-${o.punto}`} accessibilityRole="button" accessibilityLabel={`Cambiar a ${o.nombre}`} onPress={() => pone(k, o, { nota: x.nota, otras: x.otras!.map((y) => (y === o ? s : y)) })} style={{ minHeight: 54, justifyContent: 'center', borderTopWidth: 1, borderColor: C.linea, paddingVertical: 6 }}><T t={17} peso="media" lineas={1}>{o.nombre}</T><T t={15} medio lineas={1}>{o.detalle}</T></Pressable>)}</View> : null}
      {claro(x) ? null : <View style={{ gap: 8 }}>{s ? null : <T t={15} medio>{PREGUNTA[x.falta ?? 'buscar']}</T>}{x.duda ? <T t={15} medio>{`Has dicho «${x.dicho}». ¿Es este?`}</T> : null}{x.duda ? <Boton alto={50} alPulsar={() => pone(k, s)}>Sí, es este</Boton> : null}{x.falta === 'mapa' ? <Boton alto={50} tono="suave" icono="mapa" alPulsar={() => ve({ p: 'mapas' })}>Ver los mapas</Boton> : null}<Boton alto={50} tono={x.duda || x.falta === 'mapa' ? 'suave' : 'azul'} alPulsar={() => busca(k, x)}>{x.duda ? 'Es otro' : 'Decir dónde está'}</Boton></View>}
    </View>;
  };
  const todos = plan ? [...plan.paradas, ...(plan.destino ? [plan.destino] : [])] : [], listo = !!plan?.destino && todos.every(claro), quiere = memoria?.pedido.evitar ?? [];
  return <Pagina titulo="Dime el viaje" alVolver={vuelve} pie={plan ? <Boton apagado={!listo} alPulsar={() => { if (memoria && listo) sale(plan, memoria.pedido, false); }}>Hacer la ruta</Boton> : hayDictado() ? <Boton icono="micro" alto={marcha ? 110 : 76} apagado={fase === 'piensa'} alPulsar={() => { if (!fase) void dicta(); }}>{fase === 'oye' ? 'Te escucho' : 'Hablar'}</Boton> : undefined}>
    <ScrollView keyboardShouldPersistTaps="always" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20, gap: 12 }}>
      {marcha ? <View style={{ gap: 10 }}><T t={22} peso="media">{t || 'Pulsa y di a dónde vamos. En marcha no se escribe.'}</T>{plan ? null : <Boton tono="suave" alto={50} alPulsar={() => ponAcomp(true)}>Soy el acompañante</Boton>}</View>
        : <View style={{ borderRadius: 7, backgroundColor: C.papel, borderWidth: 1.5, borderColor: fase === 'oye' ? C.accion : C.tinta, paddingHorizontal: 14, paddingVertical: 8 }}><TextInput value={t} onChangeText={(x) => { turno.current++; ponFase(''); ponPlan(null); ponT(x.replace(/\n/g, ' ')); }} multiline blurOnSubmit returnKeyType="go" onSubmitEditing={() => { if (t.trim()) void hace(t, false); }} accessibilityLabel="Tu viaje" placeholder={fase === 'oye' ? 'Te escucho' : 'Escribe el viaje entero'} placeholderTextColor={C.medio} allowFontScaling={false} style={{ minHeight: 78, fontFamily: LETRA.media, fontSize: 20, lineHeight: 27, color: C.tinta, textAlignVertical: 'top', outlineStyle: 'none' } as object} /></View>}
      {error ? <View style={{ backgroundColor: C.aviso, borderRadius: 7, padding: 14 }}><T t={16} color={sobre(C.aviso)}>{error}</T></View> : null}
      {fase === 'piensa' ? <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', height: 50 }}><ActivityIndicator color={C.medio} /><T medio>Preparando el viaje</T></View> : null}
      {!marcha && !plan && !fase && t.trim() ? <Boton alPulsar={() => void hace(t, false)}>Hacer la ruta</Boton> : null}
      {todos.length ? <View style={{ gap: 8 }}>{todos.map((x, k) => fila(x, k, k === todos.length - 1 && !!plan?.destino))}{quiere.length ? <T t={15} medio>{`Evitando ${quiere.map((k) => evita[k]).join(' y ')}`}</T> : null}</View> : null}
      {!plan && !fase && !marcha && !t.trim() ? <View style={{ gap: 4 }}><T t={18} peso="fuerte" style={{ marginTop: 8 }}>Por ejemplo</T>{EJEMPLOS.map((x, k) => <Pressable key={x} accessibilityRole="button" onPress={() => ponT(x)} style={{ paddingVertical: 12, borderBottomWidth: k === EJEMPLOS.length - 1 ? 0 : 1, borderColor: C.linea }}><T t={17}>{`«${x}»`}</T></Pressable>)}<T t={15} medio style={{ marginTop: 8 }}>Entiende viajes, no conversación. «Casa de mi tío» o «el gimnasio» te los pregunta una vez y se los guarda en Favoritos. Tus sitios y viajes se quedan en el móvil. Para oírte usa el dictado del móvil, que a veces necesita internet.</T></View> : null}
    </ScrollView></Pagina>;
}
