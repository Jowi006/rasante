"""Radares fijos de Espana, de OpenStreetMap, para app/src/datos/radares.json. Cada uno: [latitud, longitud, limite o 0, rumbo del coche vigilado o -1].
  curl --data-urlencode 'data=[out:json][timeout:90];area["ISO3166-1"="ES"][admin_level=2]->.e;(node["highway"="speed_camera"](area.e);relation["enforcement"="maxspeed"](area.e););out body geom;' https://overpass-api.de/api/interpreter -o radares.json
  python mapas/radares.py radares.json"""
import json, math, sys
from pathlib import Path
E = json.load(open(sys.argv[1], encoding="utf8"))["elements"]; R = {}
num = lambda t: int(t) if (t or "").strip().isdigit() and 20 <= int(t) <= 120 else 0
def rumbo(a, b): return round(math.degrees(math.atan2((b[1] - a[1]) * math.cos(math.radians(a[0])), b[0] - a[0])) % 360)
def lejos(a, b): return math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * math.cos(math.radians(a[0])))
for x in E:
    t = x.get("tags", {})
    if x["type"] == "node" and t.get("camera:type") != "traffic_signals" and t.get("temporary") not in ("yes", "true"): R[x["id"]] = [x["lat"], x["lon"], num(t.get("maxspeed")), []]
for x in E:
    if x["type"] != "relation": continue
    p = {r: [(m["lat"], m["lon"], m["ref"]) for m in x["members"] if m["role"] == r and m["type"] == "node"] for r in ("from", "to", "device")}
    for d in p["device"]:
        r = R.get(d[2])
        if not r: continue
        r[2] = r[2] or num(x["tags"].get("maxspeed"))
        a = p["from"][0] if p["from"] else None; b = p["to"][0] if p["to"] else d
        # el rumbo junto al radar: si «from» y «to» estan muy lejos, la recta entre ellos no vale
        if a and 15 < lejos(a, b) < 2500: r[3].append(rumbo(a, b))
o = []
for la, lo, v, g in R.values():
    juntos = g and max(abs((x - g[0] + 180) % 360 - 180) for x in g) < 50
    o.append([round(la, 5), round(lo, 5), v, g[0] if juntos else -1])
o.sort(); s = Path(__file__).parent / "../app/src/datos/radares.json"; s.write_text("[\n" + ",\n".join(json.dumps(x, separators=(",", ":")) for x in o) + "\n]\n", "utf8")
print(len(o), "radares;", sum(x[3] >= 0 for x in o), "con sentido;", sum(x[2] > 0 for x in o), "con limite")
