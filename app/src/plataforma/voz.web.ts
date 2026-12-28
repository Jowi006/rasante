import { SONIDOS } from './sonidos';
import type { OpcionesVoz, Trozo, VozMovil } from './voz.tipos';
const S = () => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis), url = (a: number | string) => (typeof a === 'string' ? a : (a as unknown as { uri: string }).uri);
export async function voces(): Promise<VozMovil[]> { return (S()?.getVoices() ?? []).filter((v) => v.lang.startsWith('es')).map((v) => ({ id: v.voiceURI, nombre: v.name, buena: true, sinInternet: v.localService })); }
const audio = (u: string, vol: number) => new Promise<void>((ok) => { const a = new Audio(u); a.volume = Math.min(1, vol); a.onended = a.onerror = () => ok(); a.play().catch(() => ok()); });
export async function habla(t: Trozo[], o: OpcionesVoz): Promise<void> {
  const texto = t.map((x) => x.texto ?? '').join(' '); const w = globalThis as unknown as { dichos?: string[] }; (w.dichos ??= []).push(texto);
  for (const x of t) if (x.archivo !== undefined) await audio(url(x.archivo), o.volumen); else await new Promise<void>((ok) => { const s = S(), v = s?.getVoices() ?? []; if (!s || !v.length) return ok(); const u = new SpeechSynthesisUtterance(x.texto!); u.lang = 'es-ES'; u.voice = v.find((k) => k.voiceURI === o.voz) ?? null; u.rate = o.ritmo; u.pitch = o.tono; u.volume = o.volumen; u.onend = u.onerror = () => ok(); s.speak(u); });
}
export async function calla(): Promise<void> { S()?.cancel(); }
export async function suena(s: keyof typeof SONIDOS, volumen: number): Promise<void> { void audio(url(SONIDOS[s]), volumen); }
export async function calienta(): Promise<void> { /* nada */ }
