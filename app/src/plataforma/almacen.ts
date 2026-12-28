import { File, Paths } from 'expo-file-system';
// Guarda los datos de la persona en un archivo del propio movil. No sale de aqui.
const f = (c: string) => new File(Paths.document, `${c}.json`);
export async function lee<T>(clave: string): Promise<T | null> { for (const c of [clave, `${clave}.copia`]) { try { const a = f(c); if (a.exists) return JSON.parse(await a.text()) as T; } catch { /* se prueba con la copia */ } } return null; }
export async function guarda(clave: string, v: unknown): Promise<void> { const t = JSON.stringify(v), a = f(clave), b = f(`${clave}.copia`); try { if (a.exists) b.write(await a.text()); } catch { /* sin copia */ } a.write(t); }
