#!/usr/bin/env bash
# Construye las piezas del calculador de rutas con uno o varios .osm.pbf. Todas las zonas de una edicion salen de una sola construccion.
#   mapas/rutas.sh <carpeta de trabajo> <archivo.osm.pbf> [mas archivos…]        necesita: pip install "pyvalhalla==3.9.*"
# La aplicacion lleva Valhalla 3.9 (valhalla-mobile 0.6.6): si se cambia una version hay que cambiar la otra.
set -euo pipefail
W=$(realpath -m "$1"); shift; mkdir -p "$W/tiles"
valhalla_build_config --mjolnir-tile-dir "$W/tiles" --mjolnir-admin "$W/admins.sqlite" --mjolnir-timezone "" --mjolnir-tile-extract "" --mjolnir-traffic-extract "" --mjolnir-landmarks "" --mjolnir-transit-dir "" --mjolnir-transit-feeds-dir "" > "$W/valhalla.json"
valhalla_build_admins -c "$W/valhalla.json" "$@"
valhalla_build_tiles -c "$W/valhalla.json" "$@"
find "$W/tiles" -name '*.gph' | wc -l
