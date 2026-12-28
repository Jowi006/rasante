import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Platform, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaInsetsContext, SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { CTema, DIA, NOCHE } from './ui/tema';
import { carga, estado, pon, useEstado } from './estado/tienda';
import { ahora, empiezaEn, hayAtras, usePantalla, vuelve } from './navega';
import { instaladas } from './plataforma/zonas';
import { letrasDelMapa } from './plataforma/letras';
import { mira } from './plataforma/gps';
import { calienta } from './plataforma/voz';
import { esDeNoche } from './nucleo/sol';
import { PonLetras } from './ui/mapaComun';
import { Bienvenida, Inicio } from './pantallas/Inicio';
import { MapaInicio } from './pantallas/MapaInicio';
import { Buscar } from './pantallas/Buscar';
import { Encargo } from './pantallas/Encargo';
import { Rutas } from './pantallas/Rutas';
import { Salida } from './pantallas/Salida';
import { Conducir } from './pantallas/Conducir';
import { Aparcado } from './pantallas/Aparcado';
import { preciosGuardados } from './estado/precios';
import { Llegada } from './pantallas/Llegada';
import { Mapas } from './pantallas/Mapas';
import { Voces } from './pantallas/Voces';
import { TuCoche } from './pantallas/TuCoche';
import { Ajustes, Favoritos, Licencias, Notas } from './pantallas/Ajustes';

export async function recargaZonas() { try { pon({ zonas: await instaladas() }, false); } catch (e) { console.log('zonas', e); } }
export default function App() {
  const [letras] = useFonts({ Overpass_400Regular: require('../assets/letras/Overpass_400Regular.ttf'), Overpass_500Medium: require('../assets/letras/Overpass_500Medium.ttf'), Overpass_600SemiBold: require('../assets/letras/Overpass_600SemiBold.ttf'), Overpass_700Bold: require('../assets/letras/Overpass_700Bold.ttf') });
  const [mapa, ponMapa] = useState<string | null>(null), listo = useEstado((e) => e.listo), modo = useEstado((e) => e.ajustes.noche), aqui = useEstado((e) => e.aqui), x = usePantalla(), sistema = useColorScheme(), [min, ponMin] = useState(0);
  useEffect(() => {
    void (async () => { await carga(); if (!estado().ajustes.visto && ahora().p === 'inicio') empiezaEn({ p: 'bienvenida' }); ponMapa(await letrasDelMapa()); await recargaZonas(); void calienta().catch(() => {}); void preciosGuardados(); })();
    const t = setInterval(() => ponMin((n) => n + 1), 60000), b = BackHandler.addEventListener?.('hardwareBackPress', () => (ahora().p === 'conducir' || ahora().p === 'salida' ? true : hayAtras() ? vuelve() : false)); return () => { clearInterval(t); b?.remove(); };
  }, []);
  useEffect(() => { if (!listo || x.p === 'bienvenida' || x.p === 'conducir') return; let fin: (() => void) | null = null, vivo = true; void mira((l) => pon({ aqui: { punto: [l.lat, l.lon], velocidad: l.velocidad ?? 0 } }, false)).then((f) => (vivo ? (fin = f) : f())).catch(() => {}); return () => { vivo = false; fin?.(); }; }, [listo, x.p === 'bienvenida', x.p === 'conducir']);
  const noche = useMemo(() => (modo === 'auto' ? (aqui ? esDeNoche(aqui.punto[0], aqui.punto[1], Date.now()) : sistema === 'dark') : modo === 'noche'), [modo, aqui, sistema, min]), T = noche ? NOCHE : DIA;
  if (!letras || !listo || !mapa) return <View style={{ flex: 1, backgroundColor: '#0e1116' }} />;
  const S = () => { switch (x.p) {
    case 'bienvenida': return <Bienvenida />; case 'inicio': return <Inicio />; case 'buscar': return <Buscar para={x.para} titulo={x.titulo} />; case 'encargo': return <Encargo key={x.sigue ? 'sigue' : 'nuevo'} texto={x.texto} oir={x.oir} sigue={x.sigue} />; case 'elige': return <MapaInicio grande para={x.para} titulo={x.titulo} />; case 'rutas': return <Rutas key={[...x.paradas, x.destino].map((s) => s.punto).join('-')} destino={x.destino} paradas={x.paradas} estilo={x.estilo} />; case 'salida': return <Salida />; case 'conducir': return <Conducir />;
    case 'llegada': return <Llegada destino={x.destino} metros={x.metros} prueba={x.prueba} />; case 'mapas': return <Mapas />; case 'voces': return <Voces />; case 'coche': return <TuCoche />; case 'notas': return <Notas />; case 'ajustes': return <Ajustes />; case 'favoritos': return <Favoritos />; case 'licencias': return <Licencias />; case 'aparcado': return <Aparcado />; } };
  return <SafeAreaProvider><Bordes><CTema.Provider value={T}><PonLetras.Provider value={mapa}><StatusBar style={noche ? 'light' : 'dark'} /><View style={{ flex: 1, backgroundColor: T.fondo }}>{S()}</View></PonLetras.Provider></CTema.Provider></Bordes></SafeAreaProvider>;
}
/** En el ordenador se imita el hueco de la camara y de la barra de abajo del movil. */
function Bordes({ children }: { children: React.ReactNode }) { const { width: w, height: h } = useWindowDimensions(); if (Platform.OS !== 'web') return <>{children}</>; return <SafeAreaInsetsContext.Provider value={w > h ? { top: 0, bottom: 12, left: 34, right: 0 } : { top: 44, bottom: 18, left: 0, right: 0 }}>{children}</SafeAreaInsetsContext.Provider>; }
