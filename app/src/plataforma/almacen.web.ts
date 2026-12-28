const M = new Map<string, string>();
export async function lee<T>(c: string): Promise<T | null> { let t = M.get(c) ?? null; try { t = localStorage.getItem(`rasante.${c}`) ?? t; } catch { /* sin memoria del navegador */ } return t ? (JSON.parse(t) as T) : null; }
export async function guarda(c: string, v: unknown): Promise<void> { const t = JSON.stringify(v); M.set(c, t); try { localStorage.setItem(`rasante.${c}`, t); } catch { /* sin memoria del navegador */ } }
