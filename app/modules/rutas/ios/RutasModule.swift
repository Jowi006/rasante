import ExpoModulesCore
import Valhalla

/// El calculador de rutas dentro del movil. Un solo motor abierto; las peticiones van en fila.
public class RutasModule: Module {
  private let cerrojo = NSLock()
  private var motor: Valhalla?

  private func usa(_ que: (Valhalla) throws -> String) throws -> String {
    cerrojo.lock(); defer { cerrojo.unlock() }
    guard let m = motor else { throw Exception(name: "ERR_RUTAS", description: "El calculador de rutas no esta abierto") }
    do { return try que(m) } catch { throw Exception(name: "ERR_RUTA", description: String(describing: error)) }
  }

  public func definition() -> ModuleDefinition {
    Name("RasanteRutas")
    AsyncFunction("abre") { (config: String) in
      self.cerrojo.lock(); defer { self.cerrojo.unlock() }
      self.motor?.close()
      self.motor = try Valhalla(configPath: config)
    }
    AsyncFunction("ruta") { (json: String) -> String in try self.usa { try $0.route(rawRequest: json) } }
    AsyncFunction("atributos") { (json: String) -> String in try self.usa { try $0.traceAttributes(rawRequest: json) } }
    AsyncFunction("cierra") { self.cerrojo.lock(); defer { self.cerrojo.unlock() }; self.motor?.close(); self.motor = nil }
  }
}
