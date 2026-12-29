"""Fuentes que completan a OpenStreetMap: portales de CartoCiudad (CC BY 4.0) y negocios de Overture (CDLA Permissive 2.0, Apache 2.0 y CC0).

CartoCiudad: un ZIP por provincia, con un GeoPackage dentro (capa portalpk_publi). Se baja a mano y gratis de centrodedescargas.cnig.es.
Overture:    pip install overturemaps ; overturemaps download --bbox=oeste,sur,este,norte -f geojsonseq --type=place -o negocios.geojsonseq
"""
import json, math, re, sqlite3, struct, tempfile, zipfile
from pathlib import Path
from shapely import from_wkb, prepare
from shapely.geometry import Point
from normaliza import normaliza

MENUDAS = {"de", "del", "la", "las", "el", "los", "y", "i", "e", "da", "do", "das", "dos", "des", "les", "a", "al", "en", "d", "l"}
def bonito(s):
    """«CALLE» «MAYOR DE LA VILLA» -> «Calle Mayor de la Villa». Si ya viene con minusculas se respeta."""
    s = " ".join(s.split())
    return s if s != s.upper() else " ".join(p if k and p in MENUDAS else p[:1].upper() + p[1:] for k, p in enumerate(s.lower().split()))

def _punto(b):
    """Geometria de GeoPackage: cabecera propia y detras un WKB normal."""
    if b[:2] != b"GP": return None
    g = from_wkb(bytes(b[8 + {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[(b[3] >> 1) & 7]:])); g = g.geoms[0] if g.geom_type == "MultiPoint" else g
    return None if g.is_empty else (g.y, g.x)

def _gpkg(ruta, zona):
    db = sqlite3.connect(f"file:{ruta}?mode=ro", uri=True); tablas = {t.lower(): t for (t,) in db.execute("SELECT table_name FROM gpkg_contents")}
    t = next((v for k, v in tablas.items() if "portal" in k), None)
    if not t: raise SystemExit(f"{ruta}: no veo la capa de portales. Hay: {', '.join(tablas.values())}")
    col = {c[1].lower(): c[1] for c in db.execute(f'PRAGMA table_info("{t}")')}; geo = db.execute("SELECT column_name,srs_id FROM gpkg_geometry_columns WHERE table_name=?", (t,)).fetchone()
    def una(*n, obligada=False):
        r = next((col[x] for x in n if x in col), None)
        if obligada and not r: raise SystemExit(f"{ruta}: falta la columna {n[0]}. Hay: {', '.join(col.values())}")
        return f'"{r}"' if r else "NULL"
    if geo[1] not in (4258, 4326, 4081): raise SystemExit(f"{ruta}: coordenadas EPSG:{geo[1]}, esperaba grados (4258 o 4081)")
    q = f'SELECT {una("tipo_porpk","tipo")},{una("tipo_vial")},{una("nombre_via","nom_via","nombre_vial",obligada=True)},{una("numero",obligada=True)},{una("extension")},{una("cod_postal","codigo_postal")},"{geo[0]}" FROM "{t}"'
    for tipo, tv, via, num, ext, cp, g in db.execute(q):
        if not via or num in (None, "", 0, "0") or re.sub(r"\W", "", str(tipo or "").lower()) in ("pk", "puntokilometrico"): continue
        p = _punto(g) if g else None
        if p and zona.contains(Point(p[1], p[0])): yield bonito(f"{tv or ''} {via}"), f"{num}{(' ' + str(ext)) if ext else ''}".strip(), str(cp or "").zfill(5) if cp else "", p[0], p[1]
    db.close()

def portales_cartociudad(ruta, zona):
    """ruta: un .gpkg, un .zip o una carpeta con varios. Solo salen los portales que caen dentro de la zona."""
    prepare(zona); r = Path(ruta); l = sorted([*r.rglob("*.zip"), *r.rglob("*.gpkg")]) if r.is_dir() else [r]
    if not l: raise SystemExit(f"En {ruta} no hay archivos de CartoCiudad (.zip o .gpkg)")
    for f in l:
        if f.suffix.lower() != ".zip": yield from _gpkg(f, zona); continue
        with zipfile.ZipFile(f) as z, tempfile.TemporaryDirectory() as d:
            for n in z.namelist():
                if n.lower().endswith(".gpkg"): s = Path(d) / Path(n).name; s.write_bytes(z.read(n)); yield from _gpkg(s, zona)

# clase de Overture -> (tipo nuestro, importancia). Primero lo concreto y, si nada encaja, la familia general
CONCRETO = [(("gas_station", "fueling"), ("gasolinera", 2)), (("ev_charging", "charging_station"), ("carga", 4)), (("hospital",), ("salud", 1)), (("factory", "manufactur", "industrial", "warehouse", "machine_shop", "metal_", "foundry", "wholesale", "logistic", "chemical", "plastic", "mill", "sawmill"), ("fabrica", 4)),
            (("supermarket", "shopping_mall", "department_store"), ("tienda", 3)), (("train_station", "bus_station", "airport"), ("transporte", 2)), (("parking",), ("aparcamiento", 5))]
FAMILIA = {"food_and_drink": ("comida", 5), "shopping": ("tienda", 5), "health_care": ("salud", 4), "lodging": ("dormir", 4), "sports_and_recreation": ("deporte", 5), "cultural_and_historic": ("cultura", 4), "arts_and_entertainment": ("cultura", 4), "education": ("servicio", 5), "community_and_government": ("servicio", 5), "lifestyle_services": ("tienda", 5), "travel_and_transportation": ("servicio", 5)}
def clase(p):
    t = p.get("taxonomy") or {}; j = [x for x in (t.get("hierarchy") or []) if x]; s = " ".join([t.get("primary") or "", p.get("basic_category") or "", *j[1:]]).lower()
    return next((v for claves, v in CONCRETO if any(re.search(rf"(^|[ _]){x}", s) for x in claves)), None) or FAMILIA.get(j[0].lower() if j else "", ("empresa", 5))

def negocios_overture(ruta, zona, ya, confianza=.5, empresas=.3):
    """Solo negocios con nombre y confianza suficiente (a las empresas y fabricas se les pide menos: son las que mas faltan), y que no esten ya en OpenStreetMap con el mismo nombre a menos de 120 m."""
    prepare(zona); cerca = {}
    for _, _, t, la, lo in ya:
        n = normaliza(t.get("name:es") or t.get("name") or "")
        if n: cerca.setdefault(n, []).append((la, lo, t))
    out = []
    with open(ruta, encoding="utf8") as f:
        for linea in f:
            linea = linea.strip().lstrip("\x1e")
            if not linea: continue
            o = json.loads(linea); p = o.get("properties", o); lo, la = o["geometry"]["coordinates"][:2]
            n = ((p.get("names") or {}).get("primary") or "").strip()
            if not n or (p.get("confidence") or 0) < min(confianza, empresas) or "closed" in (p.get("operating_status") or "") or (((p.get("taxonomy") or {}).get("hierarchy") or [""])[0] == "geographic_entities") or not zona.contains(Point(lo, la)): continue
            k = clase(p)
            if (p.get("confidence") or 0) < (empresas if k[0] in ("empresa", "fabrica") else confianza): continue
            de = (p.get("taxonomy") or {}).get("primary") or p.get("basic_category") or ""
            igual = next((t for a, b, t in cerca.get(normaliza(n), []) if math.hypot((la - a) * 111320, (lo - b) * 82000) < 120), None)
            if igual is not None: igual.setdefault("_clase", de); continue   # ya esta: solo se apunta de que es
            d = ((p.get("addresses") or [{}])[0] or {}).get("freeform") or ""
            t = {"name": n, "addr:street": d, "_clase": de}; cerca.setdefault(normaliza(n), []).append((la, lo, t)); out.append((k[0], k[1], t, la, lo))
    return out
