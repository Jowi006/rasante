package es.rasante.rutas

import com.valhalla.valhalla.Valhalla
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** El calculador de rutas dentro del movil. Un solo motor abierto; las peticiones van en fila. */
class RutasModule : Module() {
  private val cerrojo = Any()
  private var motor: Valhalla? = null

  private fun usa(que: (Valhalla) -> String): String = synchronized(cerrojo) {
    val m = motor ?: throw CodedException("ERR_RUTAS", "El calculador de rutas no esta abierto", null)
    try { que(m) } catch (e: Exception) { throw CodedException("ERR_RUTA", e.message ?: "Sin ruta", e) }
  }

  override fun definition() = ModuleDefinition {
    Name("RasanteRutas")
    AsyncFunction("abre") { config: String -> synchronized(cerrojo) { motor?.close(); motor = Valhalla(config) } }
    AsyncFunction("ruta") { json: String -> usa { it.routeRaw(json) } }
    AsyncFunction("atributos") { json: String -> usa { it.traceAttributesRaw(json) } }
    AsyncFunction("cierra") { synchronized(cerrojo) { motor?.close(); motor = null } }
    OnDestroy { synchronized(cerrojo) { motor?.close(); motor = null } }
  }
}
