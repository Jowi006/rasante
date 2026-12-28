export async function escucha(parcial: (t: string) => void): Promise<string> { const t = 'gasolinera'; parcial(t); return t; }
export const hayDictado = (): boolean => true;
