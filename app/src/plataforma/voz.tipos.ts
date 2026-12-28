export interface VozMovil { id: string; nombre: string; buena: boolean; sinInternet: boolean }
export interface OpcionesVoz { voz: string | null; ritmo: number; tono: number; volumen: number; bajarMusica: boolean }
export interface Trozo { archivo?: number | string; texto?: string }
