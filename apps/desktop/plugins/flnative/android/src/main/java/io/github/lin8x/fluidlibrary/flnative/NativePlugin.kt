package io.github.lin8x.fluidlibrary.flnative

import android.app.Activity
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.view.View
import android.view.WindowManager
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.content.FileProvider
import androidx.activity.result.ActivityResult
import android.provider.DocumentsContract
import app.tauri.annotation.ActivityCallback
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.Permission
import app.tauri.annotation.PermissionCallback
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSArray
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin
import java.io.File
import java.security.KeyStore
import java.security.MessageDigest
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

@InvokeArg class PathArgs { lateinit var path: String }
@InvokeArg class ValueArgs { lateinit var value: String }
@InvokeArg class SecureArgs { var on: Boolean = true }
@InvokeArg class OutFile { var name: String = "export"; var mime: String = ""; var data: String = "" }
@InvokeArg class FilesArgs { var files: Array<OutFile> = arrayOf() }
@InvokeArg class MediaArgs { var title: String = ""; var text: String = ""; var playing: Boolean = false; var bg: Boolean = true; var pip: Boolean = true }
@InvokeArg class RemindPlanArgs { var plan: String = "[]"; var clear: Boolean = false }
@InvokeArg class RemindShowArgs { var entry: String = "{}" }
@InvokeArg class IconArgs { var id: String = "" }
@InvokeArg class RemindAskArgs { var ask: Boolean = false }
@InvokeArg class SpeakArgs { lateinit var text: String; var rate: Float = 1f; var pitch: Float = 1f; var volume: Float = 1f; var lang: String? = null; var voice: String? = null }

@TauriPlugin(permissions = [Permission(strings = [android.Manifest.permission.POST_NOTIFICATIONS], alias = "notifications")])
class NativePlugin(private val activity: Activity) : Plugin(activity) {
    private val alias = "fluidlibrary-unlock"
    private val prefs by lazy { activity.getSharedPreferences("flnative", Context.MODE_PRIVATE) }

    // Screenshots stay allowed (people share quotes from what they read); setSecure can still block them.

    // Android 15+ draws apps edge to edge. Keep the app clear of the status bar, the navigation bar,
    // camera cutouts and the keyboard by padding the content view by those insets.
    private var web: android.webkit.WebView? = null

    // In picture-in-picture the activity is paused, which also pauses the WebView's drawing; keep it
    // drawing there so the floating window shows the sentence being read as it changes.
    override fun onPause() {
        if (Build.VERSION.SDK_INT >= 26 && activity.isInPictureInPictureMode) {
            android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({ web?.onResume() }, 150)
        }
    }

    override fun load(webView: android.webkit.WebView) {
        web = webView
        remindOpened(activity.intent)
        activity.runOnUiThread {
            val root = activity.findViewById<View>(android.R.id.content)
            ViewCompat.setOnApplyWindowInsetsListener(root) { v, insets ->
                val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime())
                v.setPadding(b.left, b.top, b.right, b.bottom)
                WindowInsetsCompat.CONSUMED
            }
            ViewCompat.requestApplyInsets(root)
        }
    }

    // ---- export: save where the reader picks, or share ----
    private var pendingFiles: Array<OutFile> = arrayOf()
    private fun safeName(n: String) = n.replace(Regex("[\\\\/:*?\"<>|]+"), " ").trim().ifEmpty { "export" }
    private fun mimeOf(f: OutFile) = f.mime.ifEmpty { "application/octet-stream" }

    /** One file: the system's "save as" screen. Several: pick a folder, and each is saved in it. */
    @Command
    fun exportFiles(invoke: Invoke) {
        val files = invoke.parseArgs(FilesArgs::class.java).files
        if (files.isEmpty()) { invoke.resolve(JSObject().put("saved", 0)); return }
        pendingFiles = files
        if (files.size == 1) {
            val i = Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mimeOf(files[0])).putExtra(Intent.EXTRA_TITLE, safeName(files[0].name))
            startActivityForResult(invoke, i, "exportOneDone")
        } else {
            startActivityForResult(invoke, Intent(Intent.ACTION_OPEN_DOCUMENT_TREE), "exportTreeDone")
        }
    }
    @ActivityCallback
    fun exportOneDone(invoke: Invoke, result: ActivityResult) {
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) { invoke.resolve(JSObject().put("saved", 0)); return }
        try {
            activity.contentResolver.openOutputStream(uri, "wt")!!.use { it.write(Base64.decode(pendingFiles[0].data, Base64.DEFAULT)) }
            invoke.resolve(JSObject().put("saved", 1))
        } catch (e: Exception) { invoke.reject("Couldn't save: " + e.message) }
    }
    @ActivityCallback
    fun exportTreeDone(invoke: Invoke, result: ActivityResult) {
        val tree = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || tree == null) { invoke.resolve(JSObject().put("saved", 0)); return }
        try {
            val dir = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
            var n = 0
            for (f in pendingFiles) {
                val doc = DocumentsContract.createDocument(activity.contentResolver, dir, mimeOf(f), safeName(f.name)) ?: continue
                activity.contentResolver.openOutputStream(doc, "wt")!!.use { it.write(Base64.decode(f.data, Base64.DEFAULT)) }
                n++
            }
            invoke.resolve(JSObject().put("saved", n))
        } catch (e: Exception) { invoke.reject("Couldn't save: " + e.message) }
    }
    /** Hand files to another app (messages, mail, Drive...) with the share sheet. */
    @Command
    fun shareFiles(invoke: Invoke) {
        val files = invoke.parseArgs(FilesArgs::class.java).files
        try {
            val dir = File(activity.cacheDir, "shared").apply { deleteRecursively(); mkdirs() }
            val uris = ArrayList<Uri>()
            for (f in files) {
                val file = File(dir, safeName(f.name)); file.writeBytes(Base64.decode(f.data, Base64.DEFAULT))
                uris.add(FileProvider.getUriForFile(activity, activity.packageName + ".fbupdates", file))
            }
            val send = if (uris.size == 1) Intent(Intent.ACTION_SEND).putExtra(Intent.EXTRA_STREAM, uris[0])
                       else Intent(Intent.ACTION_SEND_MULTIPLE).putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
            send.setType(if (files.isNotEmpty()) mimeOf(files[0]) else "*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            activity.startActivity(Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
            invoke.resolve(JSObject())
        } catch (e: Exception) { invoke.reject("Couldn't share: " + e.message) }
    }

    @Command
    fun setSecure(invoke: Invoke) {
        val on = invoke.parseArgs(SecureArgs::class.java).on
        activity.runOnUiThread {
            if (on) activity.window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
            else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }
        invoke.resolve(JSObject())
    }

    /** Which store installed us: decides how updates are applied. */
    @Command
    fun installSource(invoke: Invoke) {
        val pm = activity.packageManager
        val installer = try {
            if (Build.VERSION.SDK_INT >= 30) pm.getInstallSourceInfo(activity.packageName).installingPackageName
            else @Suppress("DEPRECATION") pm.getInstallerPackageName(activity.packageName)
        } catch (e: Exception) { null }
        invoke.resolve(JSObject().put("installer", installer ?: ""))
    }

    /** Hand a verified APK to the system installer. */
    @Command
    fun installApk(invoke: Invoke) {
        val path = invoke.parseArgs(PathArgs::class.java).path
        if (Build.VERSION.SDK_INT >= 26 && !activity.packageManager.canRequestPackageInstalls()) {
            activity.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.packageName)))
            invoke.reject("Allow FluidLibrary to install updates, then tap Update now again.")
            return
        }
        val uri = FileProvider.getUriForFile(activity, activity.packageName + ".fbupdates", File(path))
        val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.startActivity(intent)
        invoke.resolve(JSObject())
    }

    /** SHA-256 of our own signing certificate, compared with the official fingerprint. */
    @Command
    fun appCertSha256(invoke: Invoke) {
        val pm = activity.packageManager
        val sigs = if (Build.VERSION.SDK_INT >= 28) {
            pm.getPackageInfo(activity.packageName, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo?.apkContentsSigners
        } else @Suppress("DEPRECATION") pm.getPackageInfo(activity.packageName, PackageManager.GET_SIGNATURES).signatures
        val cert = sigs?.firstOrNull()?.toByteArray()
        val hex = cert?.let { MessageDigest.getInstance("SHA-256").digest(it).joinToString(":") { b -> "%02X".format(b) } } ?: ""
        invoke.resolve(JSObject().put("value", hex))
    }

    private fun key(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getEntry(alias, null) as? KeyStore.SecretKeyEntry)?.let { return it.secretKey }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        gen.init(KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).build())
        return gen.generateKey()
    }

    /** Keep the unlock token encrypted with a hardware-backed key. The app asks for
     *  a fingerprint or face (BiometricPrompt) before reading it. */
    @Command
    fun keystorePut(invoke: Invoke) {
        val v = invoke.parseArgs(ValueArgs::class.java).value
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key()) }
        val blob = c.iv + c.doFinal(v.toByteArray())
        prefs.edit().putString("token", Base64.encodeToString(blob, Base64.NO_WRAP)).apply()
        invoke.resolve(JSObject())
    }

    @Command
    fun keystoreGet(invoke: Invoke) {
        val blob = prefs.getString("token", null)?.let { Base64.decode(it, Base64.NO_WRAP) }
        if (blob == null) { invoke.reject("Biometric unlock isn't set up"); return }
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, blob.copyOfRange(0, 12))) }
        invoke.resolve(JSObject().put("value", String(c.doFinal(blob.copyOfRange(12, blob.size)))))
    }

    @Command
    fun keystoreClear(invoke: Invoke) {
        prefs.edit().remove("token").apply()
        invoke.resolve(JSObject())
    }

    // ---------- read aloud ----------
    // Android's WebView has no speechSynthesis, so read-aloud goes through the phone's own
    // text-to-speech engine (Google's, Samsung's, RHVoice, eSpeak...). The engine starts once.
    private var tts: TextToSpeech? = null
    private var ttsState = 0 // 0 starting, 1 ready, 2 failed
    private val ttsWaiting = mutableListOf<() -> Unit>()
    private val speaking = java.util.concurrent.ConcurrentHashMap<String, Invoke>()
    private var utt = 0

    private fun withTts(f: () -> Unit) {
        synchronized(ttsWaiting) {
            if (ttsState != 0) { f(); return }
            ttsWaiting.add(f)
            if (tts != null) return
        }
        tts = TextToSpeech(activity.applicationContext) { status ->
            val waiting = synchronized(ttsWaiting) {
                ttsState = if (status == TextToSpeech.SUCCESS) 1 else 2
                ttsWaiting.toList().also { ttsWaiting.clear() }
            }
            if (ttsState == 1) tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
                override fun onStart(id: String) {}
                override fun onDone(id: String) { speaking.remove(id)?.resolve(JSObject().put("done", true)) }
                override fun onStop(id: String, interrupted: Boolean) { speaking.remove(id)?.resolve(JSObject().put("done", false)) }
                @Deprecated("old API") override fun onError(id: String) { speaking.remove(id)?.reject("error") }
                override fun onError(id: String, code: Int) { speaking.remove(id)?.reject(if (code == TextToSpeech.ERROR_NOT_INSTALLED_YET) "voice-not-downloaded" else if (code == TextToSpeech.ERROR_NETWORK || code == TextToSpeech.ERROR_NETWORK_TIMEOUT) "offline" else "error $code") }
            })
            waiting.forEach { it() }
        }
    }

    /** The voices the phone's engine has, and whether any engine is installed at all. */
    @Command
    fun ttsVoices(invoke: Invoke) {
        withTts {
            val t = tts
            val list = JSArray()
            if (ttsState == 1 && t != null) {
                val voices = try { t.voices?.toList() ?: emptyList() } catch (e: Exception) { emptyList() }
                for (v in voices.sortedWith(compareBy({ it.locale.displayName }, { it.isNetworkConnectionRequired }, { it.name }))) {
                    if (v.features?.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED) == true) continue
                    list.put(JSObject().put("name", v.name).put("lang", v.locale.toLanguageTag())
                        .put("label", v.locale.displayName).put("localService", !v.isNetworkConnectionRequired))
                }
            }
            invoke.resolve(JSObject().put("ready", ttsState == 1).put("engine", t?.defaultEngine ?: "").put("voices", list))
        }
    }

    /** Speak one piece of text; resolves when it has been read ({done:false} when stopped). */
    @Command
    fun ttsSpeak(invoke: Invoke) {
        val a = invoke.parseArgs(SpeakArgs::class.java)
        withTts {
            val t = tts
            if (ttsState != 1 || t == null) { invoke.reject("no-engine"); return@withTts }
            val v = a.voice?.let { n -> try { t.voices?.firstOrNull { it.name == n } } catch (e: Exception) { null } }
            if (v != null) t.voice = v
            else if (!a.lang.isNullOrEmpty()) t.language = java.util.Locale.forLanguageTag(a.lang!!)
            t.setSpeechRate(a.rate)
            t.setPitch(a.pitch)
            val id = "fl" + (++utt)
            speaking[id] = invoke
            val params = android.os.Bundle().apply { putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, a.volume.coerceIn(0f, 1f)) }
            if (t.speak(a.text, TextToSpeech.QUEUE_FLUSH, params, id) != TextToSpeech.SUCCESS) speaking.remove(id)?.reject("error")
        }
    }

    @Command
    fun ttsStop(invoke: Invoke) {
        tts?.stop()
        speaking.keys.toList().forEach { speaking.remove(it)?.resolve(JSObject().put("done", false)) }
        invoke.resolve(JSObject())
    }

    /** Open the engine's "download voices" screen; with no engine, the store page for Google's. */
    @Command
    fun ttsGetVoices(invoke: Invoke) {
        val tries = listOf(
            Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA).apply { tts?.defaultEngine?.let { setPackage(it) } },
            Intent("com.android.settings.TTS_SETTINGS"),
            Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.tts")),
            Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.tts")))
        val engines = try { tts?.engines?.size ?: 0 } catch (e: Exception) { 0 }
        for (i in (if (engines == 0 && ttsState != 0) tries.drop(2) else tries)) {
            try { activity.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); invoke.resolve(JSObject().put("value", "ok")); return } catch (e: Exception) {}
        }
        invoke.reject("Open your phone's Settings, then search for Text-to-speech.")
    }

    // ---------- reading in the background, and picture-in-picture ----------
    /** The book, the sentence being read and whether it's playing: shown in the notification and
     *  on the lock screen; with "keep reading" on, a foreground service keeps the app reading. */
    @Command
    fun mediaUpdate(invoke: Invoke) {
        val a = invoke.parseArgs(MediaArgs::class.java)
        val ctx = activity.applicationContext
        if (a.bg && (a.playing || ReadingService.session != null)) {
            if (Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED && !prefs.getBoolean("askedNotif", false)) {
                prefs.edit().putBoolean("askedNotif", true).apply()
                activity.requestPermissions(arrayOf(android.Manifest.permission.POST_NOTIFICATIONS), 4712)
            }
            try { ReadingService.update(ctx, a.title, a.text, a.playing) } catch (e: Exception) { /* not allowed to start from the background */ }
        } else if (!a.bg) ReadingService.stop(ctx)
        // Android 12+: leaving the app while it reads shrinks it into a small floating window
        if (Build.VERSION.SDK_INT >= 31) activity.runOnUiThread {
            try {
                activity.setPictureInPictureParams(android.app.PictureInPictureParams.Builder()
                    .setAutoEnterEnabled(a.pip && a.playing).setAspectRatio(android.util.Rational(16, 10)).build())
            } catch (e: Exception) { }
        }
        invoke.resolve(JSObject())
    }

    /** A button pressed in the notification, on the lock screen or on headphones, if any. */
    @Command
    fun mediaPoll(invoke: Invoke) {
        val a = ReadingService.pending
        ReadingService.pending = null
        invoke.resolve(JSObject().put("action", a ?: "").put("pip", Build.VERSION.SDK_INT >= 26 && activity.isInPictureInPictureMode))
    }

    @Command
    fun mediaStop(invoke: Invoke) {
        ReadingService.stop(activity.applicationContext)
        if (Build.VERSION.SDK_INT >= 31) activity.runOnUiThread { try { activity.setPictureInPictureParams(android.app.PictureInPictureParams.Builder().setAutoEnterEnabled(false).build()) } catch (e: Exception) { } }
        invoke.resolve(JSObject())
    }

    // ---------- reading reminders (Reminders.kt) ----------
    /** Opened from a reminder: remember its book until the app asks (remindTake), and tell a running app. */
    private fun remindOpened(i: Intent?) {
        val book = i?.getStringExtra(Reminders.EXTRA_BOOK) ?: return
        i.removeExtra(Reminders.EXTRA_BOOK)
        // Reopening the app from the recent-apps list repeats the old intent: not a new tap.
        if (i.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return
        Reminders.opened = book
        Reminders.dismiss(activity.applicationContext)
    }
    override fun onNewIntent(intent: Intent) {
        remindOpened(intent)
        if (Reminders.opened != null) web?.post { web?.evaluateJavascript("window.dispatchEvent(new Event('fl-remind'))", null) }
    }

    @Command
    fun remindTake(invoke: Invoke) {
        val b = Reminders.opened
        Reminders.opened = null
        invoke.resolve(JSObject().put("open", b != null).put("book", b ?: ""))
    }

    @Command
    fun remindPlan(invoke: Invoke) {
        val a = invoke.parseArgs(RemindPlanArgs::class.java)
        try { Reminders.plan(activity.applicationContext, a.plan, a.clear); invoke.resolve(JSObject()) } catch (e: Exception) { invoke.reject("Couldn't set the reminders: " + e.message) }
    }

    @Command
    fun remindShow(invoke: Invoke) {
        try { Reminders.show(activity.applicationContext, org.json.JSONObject(invoke.parseArgs(RemindShowArgs::class.java).entry)); invoke.resolve(JSObject()) } catch (e: Exception) { invoke.reject("Couldn't show it: " + e.message) }
    }

    private fun remindState(): String {
        if (Reminders.enabled(activity.applicationContext)) return "granted"
        val never = Build.VERSION.SDK_INT >= 33 && activity.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            (!prefs.getBoolean("askedNotif", false) || activity.shouldShowRequestPermissionRationale(android.Manifest.permission.POST_NOTIFICATIONS))
        return if (never) "prompt" else "denied"
    }

    /** Whether notifications are allowed; with ask, asks if Android still lets us. */
    @Command
    fun remindPermission(invoke: Invoke) {
        val s = remindState()
        if (invoke.parseArgs(RemindAskArgs::class.java).ask && s == "prompt") {
            prefs.edit().putBoolean("askedNotif", true).apply()
            requestPermissionForAlias("notifications", invoke, "remindAsked")
        } else invoke.resolve(JSObject().put("state", s))
    }
    @PermissionCallback
    fun remindAsked(invoke: Invoke) { invoke.resolve(JSObject().put("state", remindState())) }

    @Command
    fun remindSettings(invoke: Invoke) {
        activity.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        invoke.resolve(JSObject())
    }

    /**
     * The launcher icon. Each one is an <activity-alias> (scripts/android-icons.sh writes them): ".MainActivity"
     * is the default and ".Icon_<id>" the others, and exactly one is enabled. Turning the new one on first means
     * the app never disappears from the launcher. Returns the id that is on.
     */
    @Command
    fun appIcon(invoke: Invoke) {
        val pm = activity.packageManager
        val pkg = activity.packageName
        val main = "$pkg.MainActivity"
        try {
            val all = pm.getPackageInfo(pkg, PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS)
                .activities.orEmpty().map { it.name }.filter { it == main || it.startsWith("$pkg.Icon_") }
            fun idOf(name: String) = if (name == main) "default" else name.removePrefix("$pkg.Icon_")
            fun state(name: String) = pm.getComponentEnabledSetting(ComponentName(pkg, name))
            fun on(name: String) = state(name).let { it == PackageManager.COMPONENT_ENABLED_STATE_ENABLED || (it == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && name == main) }
            fun turn(name: String, on: Boolean) = pm.setComponentEnabledSetting(ComponentName(pkg, name),
                if (on) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
            val id = invoke.parseArgs(IconArgs::class.java).id
            if (id.isNotEmpty()) {
                val want = all.find { idOf(it) == id } ?: return invoke.reject("no such icon")
                if (!on(want)) turn(want, true)
                all.filter { it != want && on(it) }.forEach { turn(it, false) }
            }
            invoke.resolve(JSObject().put("value", all.find { on(it) }?.let { idOf(it) } ?: "default"))
        } catch (e: Exception) { invoke.reject(e.message ?: "couldn't change the icon") }
    }
}
