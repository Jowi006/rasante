import { ExpoSpeechRecognitionModule as R } from 'expo-speech-recognition';
/** ¿Tiene el movil el espanol para entender sin internet? Si no, se usa el dictado normal del movil, que puede necesitarla. */
async function sinInternet(): Promise<boolean> { try { return R.supportsOnDeviceRecognition() && (await R.getSupportedLocales({})).installedLocales.some((l) => /^es[-_]ES/i.test(l)); } catch { return false; } }
/** Escucha una frase y devuelve lo entendido; vacio si no se ha oido nada. */
export async function escucha(parcial: (t: string) => void): Promise<string> {
  if (!(await R.requestPermissionsAsync()).granted) throw new Error('Sin permiso para el micrófono');
  const dentro = await sinInternet(); try { return await una(parcial, dentro); } catch (e) { if (!dentro) throw e; return una(parcial, false); }
}
const una = (parcial: (t: string) => void, dentro: boolean): Promise<string> => new Promise((ok, mal) => {
  let t = '', hecho = false; const limpia = () => s.forEach((x) => x.remove()), fin = () => { if (hecho) return; hecho = true; limpia(); ok(t); };
  const s = [R.addListener('result', (e) => { t = e.results[0]?.transcript ?? t; parcial(t); if (e.isFinal) fin(); }), R.addListener('error', (e) => { if (hecho) return; if (t || ['no-speech', 'aborted', 'speech-timeout'].includes(e.error)) { fin(); return; } hecho = true; limpia(); mal(new Error(`${e.error} ${e.message}`)); }), R.addListener('end', fin)];
  try { R.start({ lang: 'es-ES', interimResults: true, continuous: false, requiresOnDeviceRecognition: dentro, addsPunctuation: false }); } catch (e) { hecho = true; limpia(); mal(e as Error); }
});
export const dejaDeOir = (): void => { try { R.abort(); } catch { /* no estaba escuchando */ } };
export const hayDictado = (): boolean => { try { return R.isRecognitionAvailable(); } catch { return false; } };
