package io.github.lin8x.fluidlibrary.flnative

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.media.MediaMetadata
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Build
import android.os.IBinder

/**
 * Keeps read-aloud going with the screen off or in another app: a foreground "media playback"
 * service with a notification (and lock-screen controls) showing the book and the sentence being
 * read. Its buttons are queued for the app to pick up (NativePlugin.mediaPoll).
 */
class ReadingService : Service() {
    companion object {
        const val CHANNEL = "reading"
        const val ID = 4711
        @Volatile var pending: String? = null
        @Volatile var title = ""
        @Volatile var text = ""
        @Volatile var playing = false
        var session: MediaSession? = null

        fun update(ctx: Context, t: String, s: String, p: Boolean) {
            title = t; text = s; playing = p
            val i = Intent(ctx, ReadingService::class.java)
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
        }
        fun stop(ctx: Context) { ctx.stopService(Intent(ctx, ReadingService::class.java)) }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CHANNEL, "Reading aloud", NotificationManager.IMPORTANCE_LOW).apply { setShowBadge(false) })
        session = MediaSession(this, "FluidLibrary").apply {
            setCallback(object : MediaSession.Callback() {
                override fun onPlay() { pending = "toggle" }
                override fun onPause() { pending = "toggle" }
                override fun onSkipToNext() { pending = "next" }
                override fun onSkipToPrevious() { pending = "prev" }
                override fun onStop() { pending = "stop" }
            })
            isActive = true
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        intent?.getStringExtra("action")?.let { pending = it }
        val n = build()
        if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK) else startForeground(ID, n)
        return START_NOT_STICKY
    }

    private fun action(icon: Int, label: String, a: String, code: Int): Notification.Action {
        val pi = PendingIntent.getService(this, code, Intent(this, ReadingService::class.java).putExtra("action", a), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        return Notification.Action.Builder(Icon.createWithResource(this, icon), label, pi).build()
    }

    private fun build(): Notification {
        session?.setMetadata(MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, text).putString(MediaMetadata.METADATA_KEY_ARTIST, title).build())
        session?.setPlaybackState(PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PLAY or PlaybackState.ACTION_PAUSE or PlaybackState.ACTION_PLAY_PAUSE or PlaybackState.ACTION_SKIP_TO_NEXT or PlaybackState.ACTION_SKIP_TO_PREVIOUS or PlaybackState.ACTION_STOP)
            .setState(if (playing) PlaybackState.STATE_PLAYING else PlaybackState.STATE_PAUSED, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f).build())
        val open = packageManager.getLaunchIntentForPackage(packageName)?.let { PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE) }
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(title)
            .setContentText(text)
            .setContentIntent(open)
            .setOngoing(playing)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(action(android.R.drawable.ic_media_previous, "Previous sentence", "prev", 1))
            .addAction(action(if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play, if (playing) "Pause" else "Play", "toggle", 2))
            .addAction(action(android.R.drawable.ic_media_next, "Next sentence", "next", 3))
            .setStyle(Notification.MediaStyle().setMediaSession(session?.sessionToken).setShowActionsInCompactView(0, 1, 2))
            .build()
    }

    override fun onDestroy() {
        session?.release(); session = null
        super.onDestroy()
    }
}
