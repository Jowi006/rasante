import { ExpoSpeechRecognitionModule as R } from 'expo-speech-recognition';
/** Escucha una frase y devuelve lo entendido. Prefiere el reconocimiento de dentro del movil. */
export async function escucha(parcial: (t: string) => void): Promise<string> {
  if (!(await R.requestPermissionsAsync()).granted) throw new Error('Sin permiso para el micrófono');
  return new Promise((ok, mal) => {
    let t = ''; const s = [R.addListener('result', (e) => { t = e.results[0]?.transcript ?? t; parcial(t); if (e.isFinal) fin(); }), R.addListener('error', (e) => { limpia(); t ? ok(t) : mal(new Error(e.message)); }), R.addListener('end', () => fin())], limpia = () => s.forEach((x) => x.remove()); let hecho = false; const fin = () => { if (hecho) return; hecho = true; limpia(); ok(t); };
    R.start({ lang: 'es-ES', interimResults: true, continuous: false, requiresOnDeviceRecognition: R.supportsOnDeviceRecognition(), addsPunctuation: false });
  });
}
export const hayDictado = (): boolean => { try { return R.isRecognitionAvailable(); } catch { return false; } };
