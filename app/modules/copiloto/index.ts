import { requireNativeModule } from 'expo-modules-core';
import type { VozMovil } from '../../src/plataforma/voz.tipos';
interface M {
  voces(): Promise<VozMovil[]>;
  /** Termina cuando acaba de hablar o cuando se le calla. */
  habla(trozos: { archivo?: string; texto?: string }[], voz: string | null, ritmo: number, tono: number, volumen: number, bajarMusica: boolean): Promise<void>;
  suena(archivo: string, volumen: number): Promise<void>; calla(): Promise<void>;
}
export default requireNativeModule<M>('RasanteCopiloto');
