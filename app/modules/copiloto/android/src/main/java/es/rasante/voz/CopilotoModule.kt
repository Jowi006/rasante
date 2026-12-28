package es.rasante.voz

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.speech.tts.Voice
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.util.Locale

/**
 * La voz del copiloto. Una frase es una lista de trozos: grabaciones y texto para la voz del movil, uno detras de otro.
 * Mientras habla pide el sonido «de navegacion»: la musica baja y vuelve sola. Todo pasa en el hilo principal.
 */
class CopilotoModule : Module() {
  private val h = Handler(Looper.getMainLooper())
  private val contexto: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val audio: AudioManager by lazy { contexto.getSystemService(Context.AUDIO_SERVICE) as AudioManager }
  private val como: AudioAttributes = AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build()
  private var tts: TextToSpeech? = null
  private var listo: Boolean? = null
  private val espera = mutableListOf<() -> Unit>()
  private var foco: AudioFocusRequest? = null
  private var suena: MediaPlayer? = null
  private var frase: Frase? = null
  private var cuenta = 0

  private class Frase(val id: Int, val trozos: List<Map<String, String?>>, val voz: String?, val ritmo: Float, val tono: Float, val volumen: Float, val fin: Promise) { var i = 0; var hecha = false }

  private fun conVoz(f: () -> Unit) {
    if (listo != null) { f(); return }
    espera.add(f); if (tts != null) return
    tts = TextToSpeech(contexto) { estado -> h.post {
      listo = estado == TextToSpeech.SUCCESS
      tts?.apply {
        setAudioAttributes(como); setLanguage(Locale("es", "ES"))
        setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(id: String?) {}
          override fun onDone(id: String?) { h.post { sigue(id) } }
          @Deprecated("Lo pide Android") override fun onError(id: String?) { h.post { sigue(id) } }
          override fun onError(id: String?, codigo: Int) { h.post { sigue(id) } }
        })
      }
      val l = espera.toList(); espera.clear(); l.forEach { it() }
    } }
  }

  private fun habla(f: Frase, bajarMusica: Boolean) {
    corta(); frase = f
    val tipo = if (bajarMusica) AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK else AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
    foco = AudioFocusRequest.Builder(tipo).setAudioAttributes(como).setWillPauseWhenDucked(false).setOnAudioFocusChangeListener({ }, h).build().also { audio.requestAudioFocus(it) }
    trozo(f)
  }

  private fun trozo(f: Frase) {
    if (frase !== f || f.hecha) return
    val t = f.trozos.getOrNull(f.i) ?: return acaba(f)
    val archivo = t["archivo"]; val texto = t["texto"]; val clave = "${f.id}/${f.i}"
    if (archivo != null) {
      try {
        suena = MediaPlayer().apply {
          setAudioAttributes(como); setDataSource(contexto, Uri.parse(archivo)); setVolume(f.volumen, f.volumen)
          setOnCompletionListener { sigue(clave) }; setOnErrorListener { _, _, _ -> sigue(clave); true }; setOnPreparedListener { it.start(); try { it.playbackParams = it.playbackParams.setSpeed((f.ritmo / 1.05f).coerceIn(0.8f, 1.35f)) } catch (_: Exception) { } }; prepareAsync()
        }
      } catch (e: Exception) { sigue(clave) }
    } else conVoz {
      if (frase !== f || f.hecha) return@conVoz
      val m = tts; if (m == null || listo != true || texto.isNullOrBlank()) return@conVoz sigue(clave)
      f.voz?.let { v -> m.voices?.firstOrNull { it.name == v }?.let { m.voice = it } } ?: m.setLanguage(Locale("es", "ES"))
      m.setSpeechRate(f.ritmo); m.setPitch(f.tono)
      val p = Bundle().apply { putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, f.volumen) }
      if (m.speak(texto, TextToSpeech.QUEUE_FLUSH, p, clave) != TextToSpeech.SUCCESS) sigue(clave)
    }
  }

  private fun sigue(clave: String?) { val f = frase ?: return; if (f.hecha || clave != "${f.id}/${f.i}") return; suena?.release(); suena = null; f.i++; trozo(f) }
  private fun acaba(f: Frase) { if (f.hecha) return; f.hecha = true; if (frase === f) frase = null; foco?.let { audio.abandonAudioFocusRequest(it) }; foco = null; f.fin.resolve(null) }
  private fun corta() { val f = frase; suena?.release(); suena = null; if (tts?.isSpeaking == true) tts?.stop(); f?.let { acaba(it) } }

  override fun definition() = ModuleDefinition {
    Name("RasanteCopiloto")

    AsyncFunction("voces") { p: Promise -> h.post { conVoz {
      val l: List<Voice> = try { tts?.voices?.filter { it.locale.language == "es" && !it.features.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) } ?: emptyList() } catch (e: Exception) { emptyList() }
      var n = 0
      p.resolve(l.sortedWith(compareBy({ it.isNetworkConnectionRequired }, { it.locale.country != "ES" }, { -it.quality }, { it.name })).map { v -> n++
        mapOf("id" to v.name, "nombre" to "Voz $n" + when (v.locale.country) { "ES", "" -> ""; "US" -> ", de América"; "MX" -> ", de México"; else -> ", ${v.locale.displayCountry}" }, "buena" to (v.quality >= Voice.QUALITY_HIGH), "sinInternet" to !v.isNetworkConnectionRequired) })
    } } }

    AsyncFunction("habla") { trozos: List<Map<String, String?>>, voz: String?, ritmo: Double, tono: Double, volumen: Double, bajarMusica: Boolean, p: Promise ->
      h.post { habla(Frase(++cuenta, trozos, voz, ritmo.toFloat(), tono.toFloat(), volumen.toFloat(), p), bajarMusica) }
    }

    /** Un sonido corto que no corta la voz ni la musica. */
    AsyncFunction("suena") { archivo: String, volumen: Double, p: Promise -> h.post { try {
      MediaPlayer().apply { setAudioAttributes(como); setDataSource(contexto, Uri.parse(archivo)); setVolume(volumen.toFloat(), volumen.toFloat()); setOnCompletionListener { it.release() }; setOnErrorListener { m, _, _ -> m.release(); true }; prepare(); start() }
    } catch (_: Exception) { }; p.resolve(null) } }

    AsyncFunction("calla") { p: Promise -> h.post { corta(); p.resolve(null) } }
    OnDestroy { h.post { corta(); tts?.shutdown(); tts = null; listo = null } }
  }
}
