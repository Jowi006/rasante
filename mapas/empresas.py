"""Lo que hace falta para que las empresas salgan todas las que se pueda y con su direccion."""
import math
from shapely import STRtree, prepare
from shapely.geometry import Point, Polygon
NEGOCIO = ("empresa", "fabrica", "tienda", "servicio", "comida", "salud", "dormir", "gasolinera", "deporte", "cultura")
NAVE = {"warehouse": "fabrica", "industrial": "fabrica", "manufacture": "fabrica", "commercial": "empresa", "office": "empresa", "retail": "tienda"}
SUELO = ("industrial", "commercial", "retail")
NO_ES = ("bolera", "fronton", "refugio", "molino", "deposito", "casa ", "caserio", "villa ", "torre", "antigu", "ermita", "borda", "cabana", "polideportivo", "estacion", "tren ")

def suelo(caminos):
    """caminos: [(nombre, [(la, lo)…])] de terreno industrial o comercial -> [(nombre, poligono)]"""
    o = []
    for n, ps in caminos:
        if len(ps) < 4 or ps[0] != ps[-1]: continue
        p = Polygon([(lo, la) for la, lo in ps]); p = p if p.is_valid else p.buffer(0)
        if not p.is_empty: prepare(p); o.append((n, p))
    return o

def naves(edificios, terreno, normaliza):
    """Edificios que solo tienen nombre: «Guardian», «PepsiCo»… Vale si el edificio es una nave o si esta en un poligono."""
    arbol, o = STRtree([p for _, p in terreno]) if terreno else None, []
    for t, la, lo in edificios:
        k = NAVE.get(t.get("building", ""))
        if not k and t.get("building") == "yes" and arbol is not None and len(arbol.query(Point(lo, la), predicate="intersects")): k = "empresa"
        if k and len(t.get("name", "")) > 2 and not normaliza(t["name"]).startswith(NO_ES): o.append((k, 5, t, la, lo))
    return o

def direcciones(db, terreno):
    """A los negocios sin direccion se les pone la del portal mas cercano: con numero si esta pegado, solo la calle si esta algo lejos, y si no hay, el poligono."""
    por = db.execute("SELECT l.n,p.num,p.la,p.lo FROM portales p JOIN lugares l ON l.id=p.calle").fetchall()
    K = math.cos(math.radians(por[0][2])) if por else .74; arbol = STRtree([Point(lo * K, la) for _, _, la, lo in por]) if por else None; pol = STRtree([p for _, p in terreno]) if terreno else None; n = 0
    for i, la, lo in db.execute(f"SELECT id,la,lo FROM lugares WHERE (dir IS NULL OR dir='') AND k IN ({','.join('?' * len(NEGOCIO))})", NEGOCIO).fetchall():
        d = None
        if arbol is not None:
            q = Point(lo * K, la); j = arbol.nearest(q); m = q.distance(Point(por[j][3] * K, por[j][2])) * 111320
            d = f"{por[j][0]}, {por[j][1]}" if m <= 40 else por[j][0] if m <= 200 else None
        if not d and pol is not None: d = next((terreno[x][0] for x in pol.query(Point(lo, la), predicate="intersects") if terreno[x][0]), None)
        if d: db.execute("UPDATE lugares SET dir=? WHERE id=?", (d, i)); n += 1
    return n
