package kr.jejulivelab.jeju_live_lab

import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import io.flutter.embedding.android.FlutterFragmentActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterFragmentActivity() {
    private var speech: TextToSpeech? = null
    private var ready = false
    private var utterance: String? = null
    private var pending: MethodChannel.Result? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "jll/read_aloud")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "speak" -> {
                        val id = call.argument<String>("id")
                        val text = call.argument<String>("text")
                        val rate = call.argument<Double>("rate") ?: 0.9
                        if (id == null || text.isNullOrBlank() || text.length > TextToSpeech.getMaxSpeechInputLength()) {
                            result.success(false)
                        } else {
                            speak(id, text, rate.toFloat(), result)
                        }
                    }
                    "stop" -> {
                        if (call.argument<String>("id") == utterance) stopSpeech()
                        result.success(null)
                    }
                    else -> result.notImplemented()
                }
            }
    }

    private fun speak(id: String, text: String, rate: Float, result: MethodChannel.Result) {
        stopSpeech()
        utterance = id
        pending = result
        if (ready) {
            play(text, rate, id)
        } else {
            speech?.shutdown()
            speech = TextToSpeech(this) { status ->
                runOnUiThread {
                    if (utterance != id) return@runOnUiThread
                    val tts = speech
                    val voice = tts?.voices?.firstOrNull {
                        it.locale.language == "ko" && !it.isNetworkConnectionRequired &&
                            TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED !in it.features
                    }
                    if (status != TextToSpeech.SUCCESS || tts == null || voice == null) {
                        finish(id, false)
                        return@runOnUiThread
                    }
                    tts.voice = voice
                    tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                        override fun onStart(utteranceId: String) = Unit
                        override fun onDone(utteranceId: String) =
                            runOnUiThread { finish(utteranceId, true) }
                        @Deprecated("Required by UtteranceProgressListener")
                        override fun onError(utteranceId: String) =
                            runOnUiThread { finish(utteranceId, false) }
                    })
                    ready = true
                    play(text, rate, id)
                }
            }
        }
    }

    private fun play(text: String, rate: Float, id: String) {
        speech?.setSpeechRate(rate.coerceIn(0.5f, 2f))
        if (speech?.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            finish(id, false)
        }
    }

    private fun finish(id: String, ok: Boolean) {
        if (utterance != id) return
        utterance = null
        val result = pending
        pending = null
        result?.success(ok)
    }

    private fun stopSpeech() {
        speech?.stop()
        utterance?.let { finish(it, false) }
    }

    override fun onStop() {
        stopSpeech()
        super.onStop()
    }

    override fun onDestroy() {
        stopSpeech()
        speech?.shutdown()
        super.onDestroy()
    }
}
