export async function escucha(parcial: (t: string) => void): Promise<string> { const t = (globalThis as { rasanteDicta?: string }).rasanteDicta ?? 'gasolinera'; parcial(t); return t; }
export const hayDictado = (): boolean => true;
export const dejaDeOir = (): void => {};
