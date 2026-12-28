Trabajos que hace GitHub gratis en sus ordenadores (el repositorio tiene que ser público). En la fase 1 se copian los `.yml` a `.github/workflows/`.

| Archivo | Qué hace | Cuánto tarda, calculado |
|---|---|---|
| `android.yml` | La aplicación para Android, de pruebas (`desarrollo`) o para usar (`final`) | 15 a 30 min |
| `iphone.yml` | La aplicación para iPhone sin firmar (`.ipa`). La firma cada uno con su Apple ID al instalarla | 25 a 45 min |
| `mapas.yml` | Los mapas de las 17 comunidades, Ceuta y Melilla | 1 a 3 h |

`llave.mjs` crea la llave con la que se firma la aplicación de Android y la guarda en los secretos del repositorio. Se usa una sola vez, antes de instalar la primera versión `final`: si la llave cambia, hay que desinstalar y se pierden los favoritos.

Ninguno se ha ejecutado todavía en GitHub.
