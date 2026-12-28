import { Platform, Share } from 'react-native';
import { hora } from '../ui/piezas';
/** Prepara el mensaje y abre la ventana de compartir del movil. A quien se manda lo elige la persona. */
export const mensajeLlegada = (destino: string, llega: number) => `Voy hacia ${destino}. Llego sobre las ${hora(llega)}.`;
export async function avisaLlegada(destino: string, llega: number): Promise<void> {
  const message = mensajeLlegada(destino, llega); if (Platform.OS === 'web') { (globalThis as { rasanteMensaje?: string }).rasanteMensaje = message; return; }
  try { await Share.share({ message }); } catch { /* lo ha cerrado */ }
}
