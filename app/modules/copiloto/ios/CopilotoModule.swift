import AVFoundation
import ExpoModulesCore

/// La voz del copiloto. Una frase es una lista de trozos: grabaciones y texto para la voz del movil, uno detras de otro.
/// Mientras habla, la musica baja y vuelve sola. Todo pasa en el hilo principal.
public class CopilotoModule: Module {
  private final class Frase {
    let trozos: [[String: String]]; let voz: String?; let ritmo: Float; let tono: Float; let volumen: Float; let fin: Promise; var i = 0; var hecha = false
    init(_ t: [[String: String]], _ v: String?, _ r: Double, _ to: Double, _ vol: Double, _ p: Promise) { trozos = t; voz = v; ritmo = Float(r); tono = Float(to); volumen = Float(vol); fin = p }
  }
  private final class Oido: NSObject, AVSpeechSynthesizerDelegate, AVAudioPlayerDelegate {
    var fin: (AnyObject) -> Void = { _ in }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { DispatchQueue.main.async { self.fin(u) } }
    func audioPlayerDidFinishPlaying(_ p: AVAudioPlayer, successfully ok: Bool) { DispatchQueue.main.async { self.fin(p) } }
    func audioPlayerDecodeErrorDidOccur(_ p: AVAudioPlayer, error: Error?) { DispatchQueue.main.async { self.fin(p) } }
  }
  private let habla = AVSpeechSynthesizer(), oido = Oido()
  private var frase: Frase?, ahora: AnyObject?, efectos: [AVAudioPlayer] = []

  private func sesion(_ activa: Bool, bajar: Bool = true) {
    let s = AVAudioSession.sharedInstance()
    if activa { try? s.setCategory(.playback, mode: .voicePrompt, options: bajar ? [.duckOthers, .interruptSpokenAudioAndMixWithOthers] : []); try? s.setActive(true) }
    else { try? s.setActive(false, options: .notifyOthersOnDeactivation) }
  }
  private func trozo(_ f: Frase) {
    guard frase === f, !f.hecha else { return }
    guard f.i < f.trozos.count else { return acaba(f) }
    let t = f.trozos[f.i]
    if let a = t["archivo"], let u = URL(string: a), let p = try? AVAudioPlayer(contentsOf: u) { p.delegate = oido; p.volume = f.volumen; ahora = p; if p.play() { return } }
    else if let x = t["texto"], !x.isEmpty {
      let u = AVSpeechUtterance(string: x); u.voice = f.voz.flatMap { AVSpeechSynthesisVoice(identifier: $0) } ?? AVSpeechSynthesisVoice(language: "es-ES")
      u.rate = min(AVSpeechUtteranceMaximumSpeechRate, AVSpeechUtteranceDefaultSpeechRate * f.ritmo); u.pitchMultiplier = f.tono; u.volume = f.volumen; ahora = u; habla.speak(u); return
    }
    f.i += 1; trozo(f)
  }
  private func acaba(_ f: Frase) { guard !f.hecha else { return }; f.hecha = true; if frase === f { frase = nil }; ahora = nil; sesion(false); f.fin.resolve(nil) }
  private func corta() { guard let f = frase else { return }; (ahora as? AVAudioPlayer)?.stop(); ahora = nil; habla.stopSpeaking(at: .immediate); acaba(f) }

  public func definition() -> ModuleDefinition {
    Name("RasanteCopiloto")
    OnCreate {
      self.habla.delegate = self.oido
      self.oido.fin = { [weak self] que in
        guard let yo = self else { return }
        if let p = que as? AVAudioPlayer, let i = yo.efectos.firstIndex(where: { $0 === p }) { yo.efectos.remove(at: i); return }
        guard let f = yo.frase, yo.ahora === que else { return }; f.i += 1; yo.trozo(f)
      }
    }
    AsyncFunction("voces") { () -> [[String: Any]] in
      AVSpeechSynthesisVoice.speechVoices().filter { $0.language.hasPrefix("es") }.sorted { ($0.language != "es-ES" ? 1 : 0, -$0.quality.rawValue, $0.name) < ($1.language != "es-ES" ? 1 : 0, -$1.quality.rawValue, $1.name) }
        .map { ["id": $0.identifier, "nombre": $0.name, "buena": $0.quality != .default, "sinInternet": true] }
    }
    AsyncFunction("habla") { (trozos: [[String: String]], voz: String?, ritmo: Double, tono: Double, volumen: Double, bajarMusica: Bool, p: Promise) in
      self.corta(); let f = Frase(trozos, voz, ritmo, tono, volumen, p); self.frase = f; self.sesion(true, bajar: bajarMusica); self.trozo(f)
    }.runOnQueue(.main)
    AsyncFunction("suena") { (archivo: String, volumen: Double) in
      guard let u = URL(string: archivo), let p = try? AVAudioPlayer(contentsOf: u) else { return }
      if self.frase == nil { try? AVAudioSession.sharedInstance().setCategory(.playback, options: [.mixWithOthers]) }
      p.delegate = self.oido; p.volume = Float(volumen); self.efectos.append(p); p.play()
    }.runOnQueue(.main)
    AsyncFunction("calla") { self.corta() }.runOnQueue(.main)
  }
}
