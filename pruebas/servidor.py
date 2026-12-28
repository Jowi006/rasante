#!/usr/bin/env python3
"""Ordenador haciendo de movil: sirve los paquetes de zonas y calcula rutas con el mismo motor que lleva la aplicacion.
Lo usan la version de ordenador (simulador) y las pruebas con motor.   python servidor.py --paquetes ../paquetes [--puerto 8765]"""
import argparse, json, re, sqlite3, tempfile, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote
import valhalla
LETRAS = Path(__file__).parent.parent / "app/assets/mapa/letras"
def main():
    a = argparse.ArgumentParser(); a.add_argument("--paquetes", required=True); a.add_argument("--puerto", type=int, default=8765); v = a.parse_args()
    P = {f.stem: f for f in Path(v.paquetes).glob("*.db")}; tmp = Path(tempfile.mkdtemp(prefix="rasante-")); loc = threading.local(); cerrojo = threading.Lock()
    def db(z):
        c = getattr(loc, "c", None)
        if c is None: c = loc.c = {}
        if z not in c: c[z] = sqlite3.connect(f"file:{P[z]}?mode=ro", uri=True)
        return c[z]
    for z in P:
        for n, b in db(z).execute("SELECT nombre,datos FROM rutas"):
            f = tmp / "rutas" / n
            if not f.exists(): f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b)
    cfg = json.loads((Path(__file__).parent.parent / "app/assets/valhalla.json").read_text()); cfg["mjolnir"]["tile_dir"] = str(tmp / "rutas"); (tmp / "v.json").write_text(json.dumps(cfg)); act = valhalla.Actor(str(tmp / "v.json"))
    class H(BaseHTTPRequestHandler):
        def log_message(self, *x): pass
        def da(self, cod, b, tipo="application/json", **h):
            self.send_response(cod); self.send_header("Content-Type", tipo); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Access-Control-Allow-Headers", "*"); self.send_header("Content-Length", str(len(b))); [self.send_header(k.replace("_", "-"), x) for k, x in h.items()]; self.end_headers(); self.wfile.write(b)
        def do_OPTIONS(self): self.da(204, b"")
        def do_GET(self):
            m = re.fullmatch(r"/mapa/([\w-]+)/(\d+)/(\d+)/(\d+)\.pbf", self.path)
            if m and m[1] in P:
                z, x, y = map(int, m.groups()[1:]); r = db(m[1]).execute("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?", (z, x, 2 ** z - 1 - y)).fetchone()
                return self.da(200, r[0], "application/x-protobuf", Content_Encoding="gzip") if r else self.da(204, b"")
            m = re.fullmatch(r"/letras/([\w ]+)/(\d+-\d+)\.pbf", unquote(self.path))
            if m: f = LETRAS / m[1] / f"{m[2]}.pbf"; return self.da(200, f.read_bytes(), "application/x-protobuf") if f.exists() else self.da(404, b"")
            if self.path == "/zonas": return self.da(200, json.dumps([{**{k: json.loads(x) for k, x in db(z).execute("SELECT clave,valor FROM info")}, "bytes": P[z].stat().st_size} for z in sorted(P)]).encode())
            self.da(404, b"{}")
        def do_POST(self):
            c = self.rfile.read(int(self.headers["Content-Length"])).decode(); m = re.fullmatch(r"/sql/([\w-]+)", self.path)
            try:
                if m: j = json.loads(c); q = db(m[1]).execute(j["sql"], j.get("args", [])); n = [d[0] for d in q.description]; return self.da(200, json.dumps([dict(zip(n, r)) for r in q]).encode())
                with cerrojo: r = {"/route": act.route, "/trace_attributes": act.trace_attributes}[self.path](c)
                self.da(200, r.encode())
            except Exception as e: self.da(400, json.dumps({"error": str(e)}).encode())
    ThreadingHTTPServer.request_queue_size = 256; print("listo", sorted(P), flush=True); ThreadingHTTPServer(("127.0.0.1", v.puerto), H).serve_forever()
if __name__ == "__main__": main()
