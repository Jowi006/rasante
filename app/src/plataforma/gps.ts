import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import type { Lectura } from '../nucleo/guia';
// Ubicacion. Con la aplicacion delante llega directa; por la tarea de fondo Android la retrasa y la suelta a golpes, asi que esa solo sirve con la pantalla apagada.
// Con el viaje en marcha funciona con la pantalla apagada o con otra aplicacion delante, con un aviso fijo mientras dura.
const TAREA = 'rasante-viaje'; let oyente: ((l: Lectura) => void) | null = null, directa: Location.LocationSubscription | null = null, ultima = 0, desfase = Infinity;
const pasa = (p: Location.LocationObject): Lectura => ({ lat: p.coords.latitude, lon: p.coords.longitude, precision: p.coords.accuracy ?? 20, velocidad: p.coords.speed != null && p.coords.speed >= 0 ? p.coords.speed : null, rumbo: p.coords.heading != null && p.coords.heading >= 0 && (p.coords.speed ?? 0) > 1 ? p.coords.heading : null, t: p.timestamp / 1000 });
TaskManager.defineTask<{ locations?: Location.LocationObject[] }>(TAREA, async ({ data }) => { for (const p of data?.locations ?? []) entrega(p); });
/** Una sola fila aunque lleguen por dos caminos: fuera las repetidas y las atrasadas. La hora del satelite se pasa a la del movil con el menor retraso visto. */
function entrega(p: Location.LocationObject) {
  if (!oyente || p.timestamp <= ultima + 200) return; ultima = p.timestamp; desfase = Math.min(desfase, Date.now() - p.timestamp); oyente({ ...pasa(p), t: (p.timestamp + desfase) / 1000 });
}
export async function permiso(): Promise<boolean> { const a = await Location.getForegroundPermissionsAsync(); return a.granted || (await Location.requestForegroundPermissionsAsync()).granted; }
export async function dondeEstoy(): Promise<Lectura | null> { if (!(await permiso())) return null; const u = await Location.getLastKnownPositionAsync({ maxAge: 60000 }).catch(() => null); return pasa(u ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }))); }
/** Suave, para las pantallas de antes de salir. */
export async function mira(f: (l: Lectura) => void): Promise<() => void> { if (!(await permiso())) return () => {}; const s = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 3000, distanceInterval: 5 }, (p) => f(pasa(p))); return () => s.remove(); }
export async function empieza(f: (l: Lectura) => void): Promise<void> {
  oyente = f; ultima = 0; desfase = Infinity; directa?.remove(); directa = await Location.watchPositionAsync({ accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 }, entrega).catch(() => null);
  await Location.startLocationUpdatesAsync(TAREA, { accuracy: Location.Accuracy.BestForNavigation, activityType: Location.ActivityType.AutomotiveNavigation, timeInterval: 1000, distanceInterval: 0, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true,
    foregroundService: { notificationTitle: 'Rasante te está guiando', notificationBody: 'Toca para volver al mapa', notificationColor: '#f0142f', killServiceOnDestroy: true } }).catch((e) => { console.log('gps de fondo', e); if (!directa) throw e; });   // sin el de fondo se puede ir igual con la pantalla encendida
}
export async function termina(): Promise<void> { oyente = null; directa?.remove(); directa = null; if (await Location.hasStartedLocationUpdatesAsync(TAREA).catch(() => false)) await Location.stopLocationUpdatesAsync(TAREA); }
