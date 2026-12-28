"""Calcula con Valhalla las rutas de prueba y las guarda en datos/rutas/. Solo hace falta si se cambia rutas.json o la peticion.
   python genera_rutas.py valhalla.json"""
import json, sys, pathlib, valhalla
A = pathlib.Path(__file__).parent; act = valhalla.Actor(sys.argv[1])
FIL = ["edge.names", "edge.speed_limit", "edge.speed", "edge.road_class", "edge.tunnel", "edge.use", "edge.density", "edge.roundabout", "edge.begin_shape_index", "edge.end_shape_index", "edge.unpaved", "edge.toll", "edge.length", "edge.internal_intersection", "shape"]
def pide(o, d, **op): return {"locations": [{"lat": o[0], "lon": o[1]}, {"lat": d[0], "lon": d[1]}], "costing": "auto", "costing_options": {"auto": {"country_crossing_penalty": 0, **op}}, "language": "es-ES", "units": "kilometers", "roundabout_exits": True}
def atributos(shape): return json.loads(act.trace_attributes(json.dumps({"encoded_polyline": shape, "costing": "auto", "shape_match": "edge_walk", "filters": {"attributes": FIL, "action": "include"}})))
if __name__ == "__main__":
    for i, nom, tipo, o, d in json.loads((A / "rutas.json").read_text("utf8")):
        r = json.loads(act.route(json.dumps(pide(o, d)))); leg = r["trip"]["legs"][0]
        try: at = atributos(leg["shape"])
        except Exception as e: print(i, "SIN ATRIBUTOS", e); at = {"edges": []}
        at.pop("shape", None); at = {"edges": at["edges"]}
        (A / "datos/rutas" / f"{i}.json").write_text(json.dumps({"id": i, "nombre": nom, "tipo": tipo, "ruta": r, "atributos": [at]}, ensure_ascii=False, separators=(",", ":")), "utf8")
        s = r["trip"]["summary"]; print(f'{i:20} {s["length"]:7.1f} km {s["time"]/60:5.0f} min {len(leg["maneuvers"]):3} man. {len(at["edges"]):4} tramos')
