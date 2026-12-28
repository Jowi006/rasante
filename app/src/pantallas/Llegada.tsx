import React from 'react';
import { View } from 'react-native';
import { Icono } from '../ui/Icono';
import { Boton, Pagina, T } from '../ui/piezas';
import { useTema } from '../ui/tema';
import { Mapa } from '../ui/Mapa';
import { useEstilo } from '../ui/mapaComun';
import { cambiaFavorito, esFavorito, useEstado, type Sitio } from '../estado/tienda';
import { inicio, ve } from '../navega';
/** Sin tiempos ni medias a proposito: esto no es una carrera. */
export function Llegada({ destino: d }: { destino: Sitio; metros: number }) {
  const C = useTema(), e = useEstilo(d.punto), fav = useEstado(() => esFavorito(d));
  return <Pagina sinRelleno pie={<View style={{ gap: 10 }}><Boton alPulsar={inicio}>Terminar</Boton><View style={{ flexDirection: 'row', gap: 10 }}><Boton tono="suave" icono="estrella" style={{ flex: 1 }} alPulsar={() => cambiaFavorito(d)}>{fav ? 'Guardado' : 'Guardar'}</Boton><Boton tono="suave" icono="parking" style={{ flex: 1 }} alPulsar={() => { (globalThis as { rasanteBusca?: string }).rasanteBusca = 'aparcamiento'; ve({ p: 'buscar' }); setTimeout(() => { delete (globalThis as { rasanteBusca?: string }).rasanteBusca; }, 500); }}>Aparcar</Boton></View></View>}>
    <View style={{ paddingHorizontal: 22, paddingTop: 20, gap: 6 }}><View style={{ width: 60, height: 60, borderRadius: 14, backgroundColor: C.meta, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}><Icono de="ok" t={34} color={C.metaMedio} /></View><T t={32} peso="fuerte">Has llegado</T><T t={20} peso="media">{d.nombre}</T><T t={17} medio>{d.detalle}</T></View>
    <View style={{ flex: 1, margin: 22, borderRadius: 18, overflow: 'hidden', backgroundColor: C.suave }}><Mapa quieto estilo={e} noche={C.noche} camara={{ centro: [d.punto[1], d.punto[0]], zoom: 16.6 }} destino={[d.punto[1], d.punto[0]]} /><T t={11} medio style={{ position: 'absolute', right: 12, bottom: 8 }}>© OpenStreetMap</T></View>
  </Pagina>;
}
