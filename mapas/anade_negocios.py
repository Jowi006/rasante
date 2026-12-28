#!/usr/bin/env python3
"""Anade los negocios de Overture a una zona ya hecha, sin rehacer su mapa ni sus rutas.
  overturemaps download --bbox=oeste,sur,este,norte -f geojsonseq --type=place -o negocios.geojsonseq
  python anade_negocios.py zona.db negocios.geojsonseq [edificios.json terreno.json]
Los dos ultimos son respuestas de Overpass: edificios con nombre (out tags center) y terreno industrial o comercial (out tags geom)."""
import json, sqlite3, sys
from pathlib import Path
from shapely import STRtree
from shapely.geometry import Point, Polygon
sys.path.insert(0, str(Path(__file__).parent))
from fuentes import negocios_overture
from empresas import direcciones, naves, suelo
from normaliza import fonetica, normaliza
def main(ruta, negocios, edificios=None, terreno=None):
    db = sqlite3.connect(ruta); info = {k: json.loads(v) for k, v in db.execute("SELECT clave,valor FROM info")}
    if info.get("negocios"): sys.exit("Esta zona ya los tiene")
    zona = Polygon(info["contorno"]).buffer(.02)
    ya = [(k, r, {"name": n}, la, lo) for k, r, n, la, lo in db.execute("SELECT k,r,n,la,lo FROM lugares WHERE k NOT IN ('calle','carretera','barrio','pueblo','postal')")]
    con = [(m, la, lo) for m, la, lo in db.execute("SELECT mun,la,lo FROM lugares WHERE mun<>''")]; arbol = STRtree([Point(lo, la) for _, la, lo in con])   # municipio: el del sitio mas cercano
    n = db.execute("SELECT max(id) FROM lugares").fetchone()[0]; ter = suelo([(e["tags"].get("name", ""), [(p["lat"], p["lon"]) for p in e["geometry"]]) for e in json.load(open(terreno, encoding="utf8"))]) if terreno else []
    tengo = {normaliza(x) for a, b in db.execute("SELECT n,otros FROM lugares WHERE k NOT IN ('calle','carretera','barrio','pueblo')") for x in [a, *(b or "").split("|")]}
    propios = [x for x in naves([(e["tags"], (e.get("center") or e)["lat"], (e.get("center") or e)["lon"]) for e in json.load(open(edificios, encoding="utf8"))], ter, normaliza) if normaliza(x[2]["name"]) not in tengo] if edificios else []
    nuevos = propios + negocios_overture(negocios, zona, ya + propios)
    for k, r, t, la, lo in nuevos:
        n += 1; mun = con[arbol.nearest(Point(lo, la))][0]
        db.execute("INSERT INTO lugares(id,n,otros,k,mun,dir,la,lo,r) VALUES(?,?,?,?,?,?,?,?,?)", (n, t["name"], None, k, mun, t.get("addr:street") or None, round(la, 6), round(lo, 6), r))
        db.execute("INSERT INTO busca(rowid,fon) VALUES(?,?)", (n, " ".join(fonetica(normaliza(x)) for x in (t["name"], mun))))
    print(len(propios), "naves;", direcciones(db, ter), "direcciones puestas")
    db.execute("INSERT INTO busca(busca) VALUES('optimize')"); db.execute("UPDATE info SET valor=? WHERE clave='lugares'", (json.dumps(n),)); db.execute("INSERT INTO info VALUES('negocios',?)", (json.dumps(len(nuevos)),))
    db.commit(); db.execute("ANALYZE"); db.execute("VACUUM"); db.close(); print(len(nuevos), "negocios nuevos;", n, "lugares;", round(Path(ruta).stat().st_size / 1e6, 1), "MB")
if __name__ == "__main__": main(*sys.argv[1:5])
