"""Fabrica los sonidos de la aplicacion desde cero. python sonidos.py"""
import math, struct, wave
from pathlib import Path
S = Path(__file__).parent.parent / "app/assets/sonidos"; F = 44100
def tono(f, dur, vol=.5, arm=((1, 1), (2, .28), (3, .1)), ata=.006, cae=.05):
    n = int(F * dur); return [vol * min(1, i / (ata * F), (n - i) / (cae * F)) * sum(a * math.sin(2 * math.pi * f * k * i / F) for k, a in arm) / sum(a for _, a in arm) for i in range(n)]
def campana(f, dur, vol=.4): return [vol * math.exp(-4.2 * i / F / dur) * min(1, i / (.004 * F)) * (math.sin(2 * math.pi * f * i / F) + .35 * math.sin(2 * math.pi * f * 2.01 * i / F) * math.exp(-6 * i / F)) / 1.35 for i in range(int(F * dur))]
def mezcla(*p):
    n = max(int(t * F) + len(s) for t, s in p); o = [0.0] * n
    for t, s in p:
        for i, v in enumerate(s): o[int(t * F) + i] += v
    return o
def guarda(n, s):
    with wave.open(str(S / f"{n}.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(F); w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32000)) for v in s))
guarda("pitido", tono(660, .22, .62)); guarda("salida", tono(1320, .62, .66, cae=.18))          # el tercero, una octava mas agudo y mas largo
guarda("limite", mezcla((0, campana(740, .5, .42)), (.16, campana(587, .7, .42)))); guarda("llegada", mezcla((0, campana(523, .9)), (.15, campana(659, .9)), (.3, campana(784, 1.3)))); guarda("aviso", campana(880, .45, .38))
