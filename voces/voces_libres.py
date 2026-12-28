"""Fabrica las voces de copiloto que vienen con la aplicacion. Gratis, sin cuentas y en el propio ordenador, con voces de licencia libre.
  python voces/voces_libres.py <carpeta con davefx.onnx, sharvard.onnx, kokoro.onnx y voices.bin> [solo estas voces]
Hace falta: pip install piper-tts kokoro-onnx soundfile scipy numpy
Suena a copiloto de rally: frases cortas, vivas y con el sonido del intercomunicador de un casco. No imita a nadie."""
import csv, json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt
AQUI = Path(__file__).parent; DEST = AQUI / "../app/assets/voces"; HZ = 24000; MODELOS = Path(sys.argv[1])
# carpeta: nombre en la aplicacion, como suena, motor, voz, ritmo, tono (semitonos), intercomunicador (0 a 1)
VOCES = {
    "bruno": ("Bruno", "firme, de rally", "sharvard", 0, .88, 0, .55), "irene": ("Irene", "clara, de rally", "sharvard", 1, .88, 0, .55), "dani": ("Dani", "vivo, de rally", "davefx", None, 1.0, 0, .35),
    "nora": ("Nora", "con nervio, de rally", "kokoro", "ef_dora", 1.18, 0, .55), "alex": ("Álex", "rápido, de rally", "kokoro", "em_alex", 1.2, 0, .55), "tomas": ("Tomás", "grave y veterano", "kokoro", "em_santa", 1.02, -2, .45)}
def texto(i, t):
    """Como se le escribe a la voz: con exclamacion suena a nota cantada y no a telediario."""
    if i.startswith(("serio_", "animado_", "gracioso_", "broma_", "en")) or i in ("hacia", "sin_senal", "con_senal", "sin_ruta", "sigue", "incorpora", "vuelta", "ferri") or i.startswith(("meta", "parada", "luego")): return t
    return "¡" + t[:1].upper() + t[1:].rstrip(".,") + "!"
def recorta(a, hz):
    w = int(hz * .01); n = len(a) // w; e = np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1)); alto = np.where(e > e.max() * .012)[0]
    return a[max(0, (alto[0] - 4) * w):min(len(a), (alto[-1] + 6) * w)]
def casco(a, k):
    """Intercomunicador: sin graves ni brillo, comprimido y con un poco de grano."""
    b = sosfilt(butter(3, [230, 5200], "bandpass", fs=HZ, output="sos"), a); p = np.maximum(np.abs(b), 1e-4); env = sosfilt(butter(1, 18, fs=HZ, output="sos"), p); b = b * (np.maximum(env, .02) ** -.45); b = b / np.abs(b).max(); b = np.tanh(b * 2.1) / np.tanh(2.1)
    a = a / np.abs(a).max(); m = a * (1 - k) + b * k; return m
def acaba(a, hz, k):
    a = recorta(np.asarray(a, dtype=np.float64), hz); a = resample_poly(a, HZ, hz) if hz != HZ else a; a = casco(a, k); a = a - a.mean(); f = int(HZ * .006); r = np.linspace(0, 1, f); a[:f] *= r; a[-f:] *= r[::-1]
    rms = np.sqrt((a ** 2).mean()); a = a * (.17 / rms); return np.tanh(a * 1.05) * .95
class Motor:
    def __init__(s, cual):
        if cual == "kokoro":
            from kokoro_onnx import Kokoro
            s.k = Kokoro(str(MODELOS / "kokoro.onnx"), str(MODELOS / "voices.bin")); s.di = lambda t, voz, r, b=0: s.k.create(t, voice=voz, speed=r, lang="es")
        else:
            from piper import PiperVoice, SynthesisConfig
            v = PiperVoice.load(str(MODELOS / f"{cual}.onnx")); s.di = lambda t, voz, r, b=0: (np.concatenate([x.audio_float_array for x in v.synthesize(t, SynthesisConfig(speaker_id=voz, length_scale=r, noise_scale=.95 if b else .6, noise_w_scale=.9 if b else .4))]), v.config.sample_rate)
def main():
    F = [r for r in csv.reader(open(AQUI / "frases.csv", encoding="utf-8-sig"), delimiter=";")][1:-1]; solo = sys.argv[2].split(",") if len(sys.argv) > 2 else list(VOCES); M = {}
    for c in solo:
        nombre, car, mot, voz, r, tono, k = VOCES[c]; q = 2 ** (tono / 12); m = M[mot] = M.get(mot) or Motor(mot); D = DEST / c; D.mkdir(parents=True, exist_ok=True); s = 0; seg = json.loads((D / "voz.json").read_text("utf8"))["segundos"] if "--faltan" in sys.argv else {}
        for a, t, *_ in F:
            i = a[:-4]
            if i in seg: continue
            # las bromas: mas agudas, mas despacio y con mas vaiven, para que se note la guasa
            b = i.startswith("broma_"); q = 2 ** ((tono + 2.5 * b) / 12); rr = r * ((.9 if mot == "kokoro" else 1.1) if b else 1)
            x, hz = m.di(texto(i, t), voz, rr / q if mot == "kokoro" else rr * q, b); x = resample_poly(x, 1000, round(1000 * q)) if tono or b else x; x = acaba(x, hz, k); sf.write(D / f"{i}.mp3", x, HZ, format="MP3", bitrate_mode="CONSTANT", compression_level=.6); s += len(x) / HZ; seg[i] = round(len(x) / HZ, 2)
        (D / "voz.json").write_text(json.dumps({"nombre": nombre, "caracter": car, "modelo": mot, "segundos": seg}, ensure_ascii=False, indent=1), "utf8"); print(c, len(F), "frases,", round(s), "s,", round(sum(f.stat().st_size for f in D.glob("*.mp3")) / 1e6, 1), "MB", flush=True)
if __name__ == "__main__": main()
