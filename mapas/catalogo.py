"""Escribe catalogo.json, la lista de zonas que la aplicacion ofrece para descargar.
   python catalogo.py <carpeta con los .json de cada zona> <direccion donde estaran los .db>"""
import json, sys
from pathlib import Path
c, url = Path(sys.argv[1]), sys.argv[2].rstrip("/"); z = [json.loads(f.read_text("utf8")) for f in sorted(c.glob("*.json")) if f.name != "catalogo.json"]
z = [x for x in z if "edicion" in x]; assert z, "No hay zonas"; e = {x["edicion"] for x in z}; assert len(e) == 1, f"Hay zonas de ediciones distintas: {e}"
o = [{"id": x["id"], "nombre": x["nombre"], "edicion": x["edicion"], "bytes": x["bytes"], "url": f"{url}/{x['id']}-{x['edicion']}.db"} for x in sorted(z, key=lambda x: x["nombre"].replace("Á", "A"))]
(c / "catalogo.json").write_text(json.dumps(o, ensure_ascii=False, indent=1), "utf8"); print(len(o), "zonas,", round(sum(x["bytes"] for x in o) / 1e6), "MB")
