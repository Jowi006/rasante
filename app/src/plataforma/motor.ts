import { Directory, File, Paths } from 'expo-file-system';
import Rutas from '../../modules/rutas';
import base from '../../assets/valhalla.json';
import type { Motor } from '../nucleo/planifica';
// Valhalla dentro del movil (modules/rutas). Se abre la primera vez que hace falta.
let listo: Promise<void> | null = null;
const prepara = () => (listo ??= (async () => {
  const c = JSON.parse(JSON.stringify(base)) as { mjolnir: { tile_dir: string } }; c.mjolnir.tile_dir = decodeURI(new Directory(Paths.document, 'rutas').uri.replace('file://', '')).replace(/\/$/, '');
  const f = new File(Paths.document, 'valhalla.json'); f.write(JSON.stringify(c)); await Rutas.abre(decodeURI(f.uri.replace('file://', '')));
})());
export const motor: Motor = { ruta: async (j) => { await prepara(); return Rutas.ruta(j); }, atributos: async (j) => { await prepara(); return Rutas.atributos(j); } };
/** Tras instalar o quitar una zona hay que cerrarlo para que lea las piezas nuevas. */
export async function recargaMotor(): Promise<void> { if (listo) { listo = null; await Rutas.cierra(); } }
