import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
// El mapa lee sus letras de una carpeta: se copian una vez de dentro de la aplicacion.
const L: [string, number][] = [['Overpass Regular/0-255', require('../../assets/mapa/letras/Overpass Regular/0-255.pbf')], ['Overpass Regular/256-511', require('../../assets/mapa/letras/Overpass Regular/256-511.pbf')], ['Overpass Regular/8192-8447', require('../../assets/mapa/letras/Overpass Regular/8192-8447.pbf')], ['Overpass SemiBold/0-255', require('../../assets/mapa/letras/Overpass SemiBold/0-255.pbf')], ['Overpass SemiBold/256-511', require('../../assets/mapa/letras/Overpass SemiBold/256-511.pbf')], ['Overpass SemiBold/8192-8447', require('../../assets/mapa/letras/Overpass SemiBold/8192-8447.pbf')]];
export async function letrasDelMapa(): Promise<string> {
  for (const [n, m] of L) { const [c, a] = n.split('/') as [string, string], d = new Directory(Paths.document, 'letras', c), f = new File(d, `${a}.pbf`); if (f.exists) continue; d.create({ intermediates: true, idempotent: true }); new File((await Asset.fromModule(m).downloadAsync()).localUri!).copySync(f); }
  return `${new Directory(Paths.document, 'letras').uri.replace(/\/$/, '')}/{fontstack}/{range}.pbf`;
}
