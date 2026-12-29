#!/usr/bin/env python3
"""Prepara el paquete de una zona: <id>.db, un unico archivo SQLite con el mapa, las rutas y el buscador.

  python preparar.py --zona alava --pbf pais-vasco.osm.pbf --mapa pais-vasco.mbtiles --rutas valhalla/tiles --salida paquetes/

Antes hay que haber generado --mapa con tilemaker (capas.json, capas.lua) y --rutas con valhalla_build_tiles.
Las rutas de TODAS las zonas de una misma edicion tienen que salir de la misma construccion: comparten piezas en los bordes.
"""
import argparse, collections, gzip, json, math, os, re, sqlite3, sys, time
from pathlib import Path
import osmium
from shapely import STRtree, from_wkb, prepare
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
sys.path.insert(0, str(Path(__file__).parent))
from normaliza import normaliza, fonetica
from empresas import SUELO, direcciones, naves, suelo

AQUI = Path(__file__).parent
VIAS = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "pedestrian", "road", "service", "track", "footway", "steps", "path"}
SITIOS = {"city": 1, "town": 2, "village": 3, "suburb": 4, "hamlet": 4, "quarter": 5, "neighbourhood": 5, "square": 5, "locality": 6, "isolated_dwelling": 6}
COMIDA = {"restaurant", "cafe", "bar", "pub", "fast_food", "ice_cream", "food_court", "biergarten"}
SALUD = {"hospital", "clinic", "doctors", "pharmacy", "dentist", "veterinary"}
DORMIR = {"hotel", "hostel", "guest_house", "apartment", "camp_site", "caravan_site", "motel", "alpine_hut"}
CULTURA = {"museum", "gallery", "attraction", "viewpoint", "theme_park", "zoo", "aquarium"}
NO = {"bench", "waste_basket", "bicycle_parking", "vending_machine", "drinking_water", "fountain", "shelter", "toilets", "telephone", "post_box", "clock", "parking_space", "parking_entrance", "recycling", "grit_bin", "hunting_stand", "waste_disposal", "bbq", "table", "lounger"}

def tipo(t):
    am, sh, to = t.get("amenity", ""), t.get("shop", ""), t.get("tourism", "")
    if am == "fuel": return "gasolinera", 2
    if am == "charging_station": return "carga", 4
    if am in SALUD: return "salud", 1 if am == "hospital" else 4
    if am in COMIDA: return "comida", 5
    if sh and sh not in ("no", "vacant"): return "tienda", 3 if sh in ("supermarket", "mall") else 5
    if to in DORMIR: return "dormir", 4
    if to in CULTURA or am in ("theatre", "cinema"): return "cultura", 3
    if am == "parking": return "aparcamiento", 5
    if t.get("industrial") or t.get("man_made") == "works" or t.get("landuse") == "industrial" or t.get("building") == "industrial": return "fabrica", 4
    if t.get("office") or t.get("craft"): return "empresa", 5
    if am and am not in NO: return "servicio", 5
    if t.get("leisure") in ("sports_centre", "stadium", "swimming_pool", "park", "golf_course"): return "deporte", 5
    if t.get("historic") and t["historic"] not in ("milestone", "wayside_cross", "boundary_stone"): return "cultura", 5
    if t.get("natural") in ("peak", "saddle", "beach", "cave_entrance"): return "monte", 5
    if t.get("railway") == "station" or t.get("aeroway") == "aerodrome" or am == "bus_station": return "transporte", 2
    return None

def clase(t):
    """De que es la tienda o que cocina hace el restaurante, con las palabras de OpenStreetMap y Overture: « sports », « restaurant steak_house ». Lo usa app/src/nucleo/antojos.ts."""
    v = [t.get(k, "") for k in ("shop", "cuisine")] + [t["amenity"] if t.get("amenity") in COMIDA | {"pharmacy", "veterinary"} else "", t.get("_clase", "")]
    l = dict.fromkeys(x.strip().replace(" ", "_").lower() for s in v for x in re.split("[;,]", s)); l = [x for x in l if x and x not in ("yes", "no") and len(x) < 40][:6]
    return f" {' '.join(l)} " if l else None

IDIOMAS = ("name:es", "name", "name:eu", "name:ca", "name:gl", "name:oc", "name:ast", "name:an", "alt_name", "old_name", "short_name", "official_name", "loc_name")
def nombres(t):
    vistos, out = set(), []
    if t.get("name", "").startswith(t.get("name:es", "") + "-") and t.get("name:es"): t = {**t, "name:es": t["name"], "name": t["name:es"]}   # Vitoria-Gasteiz, no Vitoria
    for k in IDIOMAS:
        v = t.get(k, "")
        for n in [v, *re.split(r"\s*/\s*", v)] if " / " in v else v.split(";"):
            n = n.strip()
            if n and normaliza(n) not in vistos: vistos.add(normaliza(n)); out.append(n)
    return out

def distancia(a, b): return math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * math.cos(math.radians(a[0])))

def limite_entero(pbf, iso):
    """El recorte de una comunidad a veces trae su frontera a medias (Navarra, por Petilla). Entonces se pide entera a OpenStreetMap."""
    import urllib.request, xml.etree.ElementTree as X
    from shapely.geometry import LineString
    from shapely.ops import polygonize
    i = next((o.id for o in osmium.FileProcessor(pbf, osmium.osm.RELATION) if o.tags.get("ISO3166-2") == iso and o.tags.get("boundary") == "administrative"), None)
    if not i: return Polygon()
    for k in range(5):
        try: r = X.fromstring(urllib.request.urlopen(urllib.request.Request(f"https://www.openstreetmap.org/api/0.6/relation/{i}/full", headers={"User-Agent": "mapas-libres"}), timeout=90).read()); break
        except OSError:
            if k == 4: raise
            time.sleep(15 * (k + 1))
    N = {n.get("id"): (float(n.get("lon")), float(n.get("lat"))) for n in r.iter("node")}; W = {w.get("id"): [N[d.get("ref")] for d in w.iter("nd")] for w in r.iter("way")}
    rel = next(x for x in r.iter("relation") if x.get("id") == str(i)); lados = lambda *p: unary_union(list(polygonize([LineString(W[m.get("ref")]) for m in rel.iter("member") if m.get("type") == "way" and m.get("role") in p])))
    return lados("outer", "").difference(lados("inner"))

def limites(pbf, niveles):
    """Poligonos administrativos: {nivel: [(etiquetas, geometria)]}"""
    out, fab = {n: [] for n in niveles}, osmium.geom.WKBFactory()
    fp = osmium.FileProcessor(pbf).with_areas(osmium.filter.KeyFilter("boundary")).with_filter(osmium.filter.KeyFilter("admin_level"))
    for o in fp:
        if o.is_area() and o.tags.get("boundary") == "administrative" and o.tags.get("admin_level") in niveles:
            try: out[o.tags["admin_level"]].append((dict(o.tags), from_wkb(fab.create_multipolygon(o))))
            except Exception: pass
    return out

def recoge(pbf, zona):
    """Lee calles, portales y sitios dentro de la zona."""
    prepare(zona); x0, y0, x1, y1 = zona.bounds
    dentro = lambda la, lo: x0 <= lo <= x1 and y0 <= la <= y1 and zona.contains(Point(lo, la))
    calles, portales, sitios, terreno, edificios = [], [], [], [], []
    claves = osmium.filter.KeyFilter("highway", "place", "shop", "amenity", "tourism", "leisure", "office", "craft", "historic", "natural", "man_made", "industrial", "landuse", "building", "railway", "aeroway", "addr:housenumber")
    for o in osmium.FileProcessor(pbf).with_locations().with_filter(claves):
        if o.is_relation(): continue
        t = dict(o.tags)
        if o.is_node(): la, lo = o.location.lat, o.location.lon
        else:
            pts = [(n.location.lat, n.location.lon) for n in o.nodes if n.location.valid()]
            if not pts: continue
            if t.get("highway"):
                if t["highway"].replace("_link", "") in VIAS and (t.get("name") or (t.get("ref") and "_link" not in t["highway"])):
                    m = pts[len(pts) // 2]
                    if dentro(*m): calles.append((t, pts))
                continue
            la, lo = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
            if t.get("landuse") in SUELO and dentro(la, lo): terreno.append(((nombres(t) or [""])[0], pts))
        if not dentro(la, lo): continue
        if t.get("addr:housenumber"): portales.append((t.get("addr:street") or t.get("addr:place") or "", t["addr:housenumber"], t.get("addr:postcode", ""), la, lo))
        pl = t.get("place")
        if pl in SITIOS and nombres(t): sitios.append(("pueblo" if SITIOS[pl] <= 3 else "plaza" if pl == "square" else "barrio", SITIOS[pl], t, la, lo)); continue
        k = tipo(t)
        if not k:
            if t.get("building") and t.get("name"): edificios.append((t, la, lo))
            continue
        if not nombres(t):
            if k[0] in ("gasolinera", "carga"): t["name"] = t.get("brand") or t.get("operator") or ("Gasolinera" if k[0] == "gasolinera" else "Punto de carga")
            else: continue
        sitios.append((k[0], k[1], t, la, lo))
    terreno = suelo(terreno)
    return calles, portales, sitios + naves(edificios, terreno, normaliza), terreno

def busca_municipio(munis):
    arbol = STRtree([g for _, g in munis])
    def f(la, lo):
        p = Point(lo, la)
        for i in arbol.query(p, predicate="intersects"): return munis[i][0]
        return ""
    return f

def buscador(db, calles, portales, sitios, municipio, extra=()):
    db.executescript("""
      CREATE TABLE lugares(id INTEGER PRIMARY KEY, n TEXT, otros TEXT, k TEXT, mun TEXT, dir TEXT, la REAL, lo REAL, r INTEGER, np INTEGER DEFAULT 0, c TEXT);
      CREATE TABLE portales(calle INTEGER, num TEXT, la REAL, lo REAL, PRIMARY KEY(calle, num)) WITHOUT ROWID;
      CREATE VIRTUAL TABLE busca USING fts5(fon, content='', tokenize='trigram');
      CREATE INDEX i_k ON lugares(k, la);""")
    n_id = 0
    def mete(n, otros, k, mun, dir_, la, lo, r, c=None):
        nonlocal n_id; n_id += 1
        db.execute("INSERT INTO lugares(id,n,otros,k,mun,dir,la,lo,r,c) VALUES(?,?,?,?,?,?,?,?,?,?)", (n_id, n, "|".join(otros) or None, k, mun, dir_ or None, round(la, 6), round(lo, 6), r, c))
        db.execute("INSERT INTO busca(rowid,fon) VALUES(?,?)", (n_id, " ".join(fonetica(normaliza(x)) for x in [n, *otros, mun])))
        return n_id
    # calles: se juntan los trozos con el mismo nombre dentro del mismo municipio
    grupos = collections.defaultdict(list)
    for t, pts in calles:
        m = pts[len(pts) // 2]; ns = nombres(t) or [t["ref"].split(";")[0]]
        grupos[(normaliza(ns[0]), municipio(*m))].append((t, pts, ns))
    por_nombre = collections.defaultdict(list)
    PRINC = {"motorway": 1, "trunk": 2, "primary": 2, "secondary": 3, "tertiary": 4}
    for (_, mun), trozos in grupos.items():
        pts = [p for _, ps, _ in trozos for p in ps]; c = (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))
        m = min(pts, key=lambda p: distancia(p, c)); ns = trozos[0][2]
        otros = list(dict.fromkeys([*ns[1:], *(r for t, _, _ in trozos for r in t.get("ref", "").split(";") if r)]))[:5]
        hay_nombre = bool(trozos[0][0].get("name")); r = min(PRINC.get(t["highway"], 5) for t, _, _ in trozos) + (1 if hay_nombre else 0)
        if ns[0] in otros: otros.remove(ns[0])
        i = mete(ns[0], otros, "calle" if hay_nombre else "carretera", mun, "", *m, r)
        for n in [*ns, *otros]: por_nombre[normaliza(n)].append((i, pts))
    # sitios: sin repetir el mismo nombre a menos de 60 m
    vistos = collections.defaultdict(list)
    for k, r, t, la, lo in sitios:
        ns = nombres(t); c = (normaliza(ns[0]), k)
        if any(distancia((la, lo), p) < 60 for p in vistos[c]): continue
        vistos[c].append((la, lo))
        d = " ".join(x for x in (t.get("addr:street", ""), t.get("addr:housenumber", "")) if x)
        i = mete(ns[0], [*ns[1:5], *([t["brand"]] if t.get("brand") and normaliza(t["brand"]) != normaliza(ns[0]) else [])], k, municipio(la, lo), d, la, lo, r, clase(t) if k in ("comida", "tienda", "salud", "empresa") else None)
        if t.get("place"):
            for n in ns: por_nombre[normaliza(n)].append((i, [(la, lo)]))   # aldeas con numero de casa y sin nombre de calle
    # portales: a su calle, buscada por nombre y cercania
    todas = [(i, p) for v in por_nombre.values() for i, ps in v for p in ps if len(ps) > 1]; arbol = STRtree([Point(p[1], p[0]) for _, p in todas])
    sin, cps, puestos = 0, collections.defaultdict(list), collections.Counter()
    for calle, num, cp, la, lo in [*portales, *extra]:
        if cp: cps[cp].append((la, lo))
        cand = por_nombre.get(normaliza(calle)) or por_nombre.get("calle " + normaliza(calle)) or []
        mejor = min(((min(distancia((la, lo), p) for p in pts), i) for i, pts in cand), default=None)
        if (not mejor or mejor[0] > 2500) and not calle:
            j = arbol.nearest(Point(lo, la)); mejor = (distancia((la, lo), todas[j][1]), todas[j][0])
            if mejor[0] > 60: mejor = None
        if not mejor or mejor[0] > 2500: sin += 1; continue
        for x in re.split(r"[;,]", num):
            x = x.strip().upper().replace(" ", "")
            if x and db.execute("INSERT OR IGNORE INTO portales VALUES(?,?,?,?)", (mejor[1], x, round(la, 6), round(lo, 6))).rowcount: puestos[mejor[1]] += 1
    db.executemany("UPDATE lugares SET np=? WHERE id=?", [(v, k) for k, v in puestos.items()])
    for cp, ps in cps.items():
        if re.fullmatch(r"\d{5}", cp) and len(ps) >= 3:
            la, lo = sum(p[0] for p in ps) / len(ps), sum(p[1] for p in ps) / len(ps); mete(cp, [], "postal", municipio(la, lo), "", la, lo, 3)
    db.execute("INSERT INTO busca(busca) VALUES('optimize')")
    return {"lugares": n_id, "portales": sum(puestos.values()), "portales_sin_calle": sin}

def bonitas(db, calles):
    """Trozos de carretera con muchas curvas seguidas, para la ruta «de curvas». Uno por cada par de kilometros."""
    db.execute("CREATE TABLE bonitas(la1 REAL, lo1 REAL, lam REAL, lom REAL, la2 REAL, lo2 REAL, km REAL, puntos REAL)")
    celdas = collections.defaultdict(lambda: [0.0, 0.0, []])
    for t, pts in calles:
        if t["highway"] not in ("primary", "secondary", "tertiary", "unclassified") or t.get("surface") in ("gravel", "dirt", "ground", "unpaved") or t.get("maxspeed") in ("20", "30", "40") or t.get("access") in ("private", "no"): continue
        if t["highway"] == "unclassified" and not t.get("ref"): continue
        q = [pts[0]]
        for p in pts[1:]:
            if distancia(q[-1], p) >= 12: q.append(p)
        for a, b, c in zip(q, q[1:], q[2:]):
            k = math.cos(math.radians(b[0])); r = math.atan2((c[1] - b[1]) * k, c[0] - b[0]) - math.atan2((b[1] - a[1]) * k, b[0] - a[0])
            g = abs(math.degrees(math.atan2(math.sin(r), math.cos(r)))); L = (distancia(a, b) + distancia(b, c)) / 2; radio = L / max(1e-6, math.radians(g))
            z = celdas[(t.get("ref") or t.get("name"), round(b[0] * 55), round(b[1] * 41))]; z[1] += L; z[2].append(b)
            if 18 < radio < 160: z[0] += g
    n = 0
    for (_, _, _), (g, L, ps) in celdas.items():
        if L < 900 or g / (L / 1000) < 170: continue
        m = ps[len(ps) // 2]; db.execute("INSERT INTO bonitas VALUES(?,?,?,?,?,?,?,?)", (*[round(x, 5) for x in (*ps[0], *m, *ps[-1])], round(L / 1000, 2), round(g / 45, 1))); n += 1
    return {"bonitas": n}

def mapa(db, mbtiles, zona):
    db.executescript("CREATE TABLE tiles(zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB, PRIMARY KEY(zoom_level, tile_column, tile_row)) WITHOUT ROWID; CREATE TABLE metadata(name TEXT, value TEXT);")
    o = sqlite3.connect(f"file:{mbtiles}?mode=ro", uri=True); prepare(zona); n = 0
    for z, x, y in o.execute("SELECT zoom_level,tile_column,tile_row FROM tiles").fetchall():
        yt, N = 2 ** z - 1 - y, 2 ** z
        la = lambda v: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * v / N))))
        if zona.intersects(box(x / N * 360 - 180, la(yt + 1), (x + 1) / N * 360 - 180, la(yt))):
            db.execute("INSERT INTO tiles VALUES(?,?,?,?)", (z, x, y, o.execute("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?", (z, x, y)).fetchone()[0])); n += 1
    b = zona.bounds
    db.executemany("INSERT INTO metadata VALUES(?,?)", [("format", "pbf"), ("minzoom", "5"), ("maxzoom", "14"), ("bounds", ",".join(f"{v:.5f}" for v in b)), ("attribution", "© colaboradores de OpenStreetMap")] + [r for r in o.execute("SELECT name,value FROM metadata WHERE name='json'")])
    return {"cuadros": n}

def rutas(db, carpeta, zona):
    """Copia las piezas de Valhalla que tocan la zona, comprimidas: Valhalla sabe leer .gph.gz tal cual."""
    db.execute("CREATE TABLE rutas(nombre TEXT PRIMARY KEY, datos BLOB) WITHOUT ROWID"); prepare(zona); n = 0
    for f in sorted(Path(carpeta).rglob("*.gph")):
        rel = f.relative_to(carpeta).as_posix(); nivel, resto = rel.split("/", 1); num = int(re.sub(r"\D", "", resto))
        g = {"0": 4, "1": 1, "2": .25}.get(nivel)
        if not g: continue
        cols = round(360 / g); x, y = -180 + (num % cols) * g, -90 + (num // cols) * g
        if zona.intersects(box(x, y, x + g, y + g)): db.execute("INSERT INTO rutas VALUES(?,?)", (rel + ".gz", gzip.compress(f.read_bytes(), 9, mtime=0))); n += 1
    return {"piezas": n}

def main():
    a = argparse.ArgumentParser(); [a.add_argument("--" + k, required=True) for k in ("zona", "pbf", "mapa", "rutas", "salida")]
    a.add_argument("--edicion", default=time.strftime("%Y-%m-%d")); a.add_argument("--portales", help="opcional: .gpkg, .zip o carpeta de CartoCiudad"); a.add_argument("--negocios", help="opcional: GeoJSONSeq de Overture Places")
    v = a.parse_args(); R = json.loads((AQUI / "regiones.json").read_text("utf8")); z = next(r for r in R["provincias"] + R["comunidades"] if r["id"] == v.zona)
    print("limites…", flush=True); L = limites(v.pbf, {str(z.get("nivel", 4)), "8"})
    zona = unary_union([g for t, g in L[str(z.get("nivel", 4))] if t.get("ISO3166-2") == z["iso"]])
    if zona.is_empty: print("frontera a medias: la pido entera…", flush=True); zona = limite_entero(v.pbf, z["iso"])
    if zona.is_empty: sys.exit(f"No encuentro el limite {z['iso']} en {v.pbf}")
    amplia = zona.buffer(.02)
    munis = [((nombres(t) or [""])[0], g) for t, g in L["8"]]
    print("lugares…", flush=True); c, p, s, terreno = recoge(v.pbf, amplia)
    from fuentes import portales_cartociudad, negocios_overture
    s += negocios_overture(v.negocios, amplia, s) if v.negocios else []
    extra = portales_cartociudad(v.portales, amplia) if v.portales else ()
    Path(v.salida).mkdir(parents=True, exist_ok=True); f = Path(v.salida) / f"{z['id']}.db"; f.unlink(missing_ok=True)
    db = sqlite3.connect(f); db.execute("PRAGMA page_size=4096"); db.execute("PRAGMA journal_mode=OFF")
    info = {"id": z["id"], "nombre": z["nombre"], "edicion": v.edicion, "formato": 1, "caja": [round(x, 5) for x in zona.bounds]}
    info |= buscador(db, c, p, s, busca_municipio(munis), extra) | bonitas(db, c); info["direcciones_puestas"] = direcciones(db, terreno); print("mapa…", flush=True); info |= mapa(db, v.mapa, amplia); print("rutas…", flush=True); info |= rutas(db, v.rutas, amplia)
    info["contorno"] = [[round(x, 3), round(y, 3)] for x, y in (max(zona.geoms, key=lambda q: q.area) if zona.geom_type == "MultiPolygon" else zona).simplify(.01).exterior.coords]
    db.execute("CREATE TABLE info(clave TEXT PRIMARY KEY, valor TEXT)"); db.executemany("INSERT INTO info VALUES(?,?)", [(k, json.dumps(x, ensure_ascii=False)) for k, x in info.items()])
    db.commit(); db.execute("ANALYZE"); db.execute("VACUUM"); db.close(); info["bytes"] = f.stat().st_size
    (Path(v.salida) / f"{z['id']}.json").write_text(json.dumps({k: x for k, x in info.items() if k != "contorno"}, ensure_ascii=False, indent=1), "utf8")
    print({k: x for k, x in info.items() if k != "contorno"})
if __name__ == "__main__": main()
