import { requireNativeModule } from 'expo-modules-core';
interface M { abre(config: string): Promise<void>; ruta(json: string): Promise<string>; atributos(json: string): Promise<string>; cierra(): Promise<void> }
export default requireNativeModule<M>('RasanteRutas');
