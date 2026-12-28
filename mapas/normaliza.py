"""Forma comparable de un nombre. Tiene que dar lo mismo que app/src/nucleo/texto.ts:
las dos se prueban con pruebas/datos/normaliza.json."""
import re, unicodedata

ABREV = {"c": "calle", "cl": "calle", "av": "avenida", "avd": "avenida", "avda": "avenida", "pl": "plaza", "pza": "plaza", "plz": "plaza",
         "ctra": "carretera", "crta": "carretera", "cta": "cuesta", "pso": "paseo", "pg": "poligono", "pol": "poligono", "trv": "travesia",
         "tr": "travesia", "urb": "urbanizacion", "sta": "santa", "sto": "santo", "gral": "general", "dr": "doctor", "ntra": "nuestra", "sra": "senora", "cno": "camino", "rda": "ronda", "bº": "barrio"}

def normaliza(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower().replace("ß", "ss"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\bc/\s*", "calle ", s)
    s = re.sub(r"[^a-z0-9ºª]+", " ", s)
    s = re.sub(r"\b([a-z]{1,3}) (\d+)\b", r"\1\2", s)          # A-124, AP 1 -> a124, ap1
    return " ".join(ABREV.get(p, p) for p in s.split())

def fonetica(n: str) -> str:
    """n ya normalizado. Junta lo que suena igual: b/v, h, ll/y, g/j, c/z/s, k/qu, tx/ch..."""
    out = []
    for p in n.split():
        if not p[0].isdigit() and not re.fullmatch(r"[a-z]{1,3}\d+", p):
            for a, b in (("tx", "X"), ("ch", "X"), ("ts", "s"), ("tz", "s"), ("sh", "s"), ("ny", "n"), ("ll", "y"), ("qu", "k"), ("gue", "Ge"), ("gui", "Gi"),
                         ("ge", "je"), ("gi", "ji"), ("ce", "se"), ("ci", "si"), ("ph", "f"), ("h", ""), ("v", "b"), ("w", "b"), ("z", "s"), ("x", "s"), ("c", "k"), ("q", "k"), ("G", "g"), ("X", "x")):
                p = p.replace(a, b)
            p = re.sub(r"(.)\1+", r"\1", p)
        if p: out.append(p)
    return " ".join(out)
