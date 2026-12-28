"""Comprueba los lectores de CartoCiudad y Overture con archivos pequenos hechos a mano segun la documentacion oficial.
   python pruebas/fuentes_prueba.py        (Con datos de verdad hay que probarlos la primera vez que se bajen.)"""
import json, sqlite3, struct, sys, tempfile, zipfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent / "mapas"))
from shapely.geometry import box
from fuentes import portales_cartociudad, negocios_overture
Z = box(-3, 42, -2, 43)
with tempfile.TemporaryDirectory() as d:
    g = Path(d) / "CARTOCIUDAD_PRUEBA.gpkg"; db = sqlite3.connect(g); pt = lambda x, y: b"GP\0\1" + struct.pack("<i", 4258) + struct.pack("<BIdd", 1, 1, x, y)
    db.executescript("CREATE TABLE gpkg_contents(table_name TEXT);CREATE TABLE gpkg_geometry_columns(table_name TEXT,column_name TEXT,srs_id INT);INSERT INTO gpkg_contents VALUES('portalpk_publi'),('manzana');INSERT INTO gpkg_geometry_columns VALUES('portalpk_publi','geom',4258);CREATE TABLE portalpk_publi(id INTEGER PRIMARY KEY,geom BLOB,tipo TEXT,tipo_vial TEXT,nombre_via TEXT,numero TEXT,extension TEXT,cod_postal TEXT)")
    db.executemany("INSERT INTO portalpk_publi(geom,tipo,tipo_vial,nombre_via,numero,extension,cod_postal) VALUES(?,?,?,?,?,?,?)", [(pt(-2.67, 42.85), "Portal", "CALLE", "MAYOR DE LA VILLA", "12", "B", "1001"), (pt(-2.6, 42.8), "PK", "CARRETERA", "A-1", "350", None, None), (pt(5, 42.8), "Portal", "CALLE", "LEJOS", "1", None, "1001")]); db.commit(); db.close()
    with zipfile.ZipFile(Path(d) / "p.zip", "w") as z: z.write(g, g.name)
    assert list(portales_cartociudad(g, Z)) == list(portales_cartociudad(Path(d) / "p.zip", Z)) == [("Calle Mayor de la Villa", "12 B", "01001", 42.85, -2.67)]
    f = Path(d) / "n.geojsonseq"; N = lambda n, c, h, x=-2.67, y=42.85, **k: json.dumps({"type": "Feature", "geometry": {"type": "Point", "coordinates": [x, y]}, "properties": {"names": {"primary": n}, "confidence": c, "basic_category": h[-1], "taxonomy": {"hierarchy": h, "primary": h[-1]}, **k}})
    f.write_text("\n".join([N("Bar Pepe", .9, ["food_and_drink", "bar"]), N("Dudoso", .3, ["shopping", "store"]), N("Mecanizados Ruiz", .9, ["services_and_business", "manufacturer"]), N("Repetido", .9, ["shopping", "store"]), N("Cerrado", .9, ["shopping", "store"], operating_status="permanently_closed"), N("Gasoil Norte", .8, ["travel_and_transportation", "gas_station"]), N("Barrio Sésamo", .9, ["shopping", "toy_store"])]), "utf8")
    r = negocios_overture(f, Z, [("tienda", 5, {"name": "Repetido"}, 42.8501, -2.6701)]); assert [(x[2]["name"], x[0]) for x in r] == [("Bar Pepe", "comida"), ("Mecanizados Ruiz", "fabrica"), ("Gasoil Norte", "gasolinera"), ("Barrio Sésamo", "tienda")], r
print("bien")
