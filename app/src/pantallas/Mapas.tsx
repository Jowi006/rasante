import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Boton, Fila, Pagina, T } from '../ui/piezas';
import { sobre, useTema } from '../ui/tema';
import { useEstado } from '../estado/tienda';
import { catalogo, instala, libre, quita } from '../plataforma/zonas';
import { DENTRO, type ZonaCatalogo } from '../plataforma/zonas.tipos';
import { recargaZonas } from '../App';
import { vuelve } from '../navega';
export const megas = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1).replace('.', ',')} GB` : b >= 1e6 ? `${Math.round(b / 1e6)} MB` : b > 0 ? 'Menos de 1 MB' : '');
export function Mapas() {
  const C = useTema(), zonas = useEstado((e) => e.zonas), [cat, ponCat] = useState<ZonaCatalogo[] | null>(null), [baja, ponBaja] = useState<{ id: string; p: number } | null>(null), [error, ponError] = useState(''), [queda, ponQueda] = useState(0), [borra, ponBorra] = useState<string | null>(null), [junta, ponJunta] = useState<ZonaCatalogo[] | null>(null);
  useEffect(() => { catalogo().then(ponCat).catch(() => { ponCat([]); ponError('No puedo ver la lista de comunidades. Hace falta internet para descargarlas.'); }); void libre().then(ponQueda).catch(() => {}); }, [zonas.length]);
  /** Mis zonas en su version de la lista. La de dentro de la aplicacion cuenta como su comunidad. */
  const nuevas = (mas?: ZonaCatalogo) => (cat ?? []).filter((c) => c.id === mas?.id || zonas.some((z) => (DENTRO[z.info.id] ?? z.info.id) === c.id));
  const alDia = async (l: ZonaCatalogo[]) => { ponJunta(null); ponError(''); for (const z of zonas) await quita(z.info.id); for (const z of l) { ponBaja({ id: z.id, p: 0 }); try { await instala(z, (p) => ponBaja({ id: z.id, p })); } catch (e) { ponError(`${z.nombre}: ${String((e as Error).message)}. Prueba otra vez.`); } await recargaZonas(); } ponBaja(null); };
  const viejas = zonas.some((z) => (cat ?? []).some((c) => c.edicion && c.edicion > z.info.edicion && c.id === (DENTRO[z.info.id] ?? z.info.id)));
  const baja1 = async (z: ZonaCatalogo) => { if (baja) return; if (queda && z.bytes * 1.6 > queda) { ponError(`No cabe: ${z.nombre} necesita ${megas(z.bytes * 1.6)} libres.`); return; } ponError(''); ponBaja({ id: z.id, p: 0 }); try { await instala(z, (p) => ponBaja({ id: z.id, p })); await recargaZonas(); } catch (e) { const m = String((e as Error).message); if (m.startsWith('EDICION')) ponJunta(nuevas(z)); else ponError(`${m}. Prueba otra vez.`); } ponBaja(null); };
  const faltan = (cat ?? []).filter((z) => !zonas.some((x) => x.info.id === z.id));
  return <Pagina titulo="Mapas" alVolver={vuelve}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
    <T t={17} medio>Descarga las comunidades por las que te mueves. Después no hace falta internet.</T>{error ? <View style={{ backgroundColor: C.aviso, borderRadius: 7, padding: 14, marginTop: 12 }}><T t={16} color={sobre(C.aviso)}>{error}</T></View> : null}
    {junta || (viejas && !baja) ? <View style={{ backgroundColor: C.aviso, borderRadius: 7, padding: 14, marginTop: 12, gap: 12 }}><T t={16} color={sobre(C.aviso)}>{junta ? 'Los mapas nuevos no encajan con los que tienes. Hay que ponerlos todos al día.' : 'Hay mapas más nuevos.'}</T><Boton alto={54} alPulsar={() => void alDia(junta ?? nuevas())}>{`Poner al día (${megas((junta ?? nuevas()).reduce((s, z) => s + z.bytes, 0))})`}</Boton></View> : null}
    <T t={18} peso="fuerte" style={{ marginTop: 22 }}>En el móvil</T>{zonas.length ? zonas.map((z, k) => <View key={z.info.id}><Fila icono="mapa" fondo={C.casa} titulo={z.info.nombre} detalle={`${megas(z.info.bytes)}, datos del ${z.info.edicion.split('-').reverse().join('/')}`} final={k === zonas.length - 1 || borra === z.info.id} derecha={<Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${z.info.nombre}`} hitSlop={8} onPress={() => ponBorra(borra === z.info.id ? null : z.info.id)} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}><Icono de="basura" color={C.medio} /></Pressable>} />{borra === z.info.id ? <Boton tono="rojo" alto={54} alPulsar={async () => { ponBorra(null); await quita(z.info.id); await recargaZonas(); }}>{`Quitar ${z.info.nombre}`}</Boton> : null}</View>) : <T medio style={{ marginTop: 8 }}>Todavía ninguno.</T>}
    <T t={18} peso="fuerte" style={{ marginTop: 26 }}>Para descargar</T>{cat === null ? <T medio style={{ marginTop: 8 }}>Mirando la lista</T> : faltan.length ? faltan.map((z, k) => <Fila key={z.id} titulo={z.nombre} detalle={baja?.id === z.id ? `Descargando, ${Math.round(baja.p * 100)} %` : megas(z.bytes) || undefined} final={k === faltan.length - 1} alPulsar={() => void baja1(z)} derecha={baja?.id === z.id ? <View style={{ width: 74, height: 8, borderRadius: 4, backgroundColor: C.apagado }}><View style={{ width: 74 * baja.p, height: 8, borderRadius: 4, backgroundColor: C.accion }} /></View> : <Icono de="baja" color={C.medio} />} />) : <T medio style={{ marginTop: 8 }}>{error ? 'Sin lista por ahora.' : 'Las tienes todas.'}</T>}
    {queda ? <T t={15} medio style={{ marginTop: 18 }}>Quedan {megas(queda)} libres en el móvil. Datos de OpenStreetMap.</T> : null}
  </ScrollView></Pagina>;
}
