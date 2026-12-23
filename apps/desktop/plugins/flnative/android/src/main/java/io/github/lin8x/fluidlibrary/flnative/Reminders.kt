package io.github.lin8x.fluidlibrary.flnative

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId

/**
 * Reading reminders. The app plans them (web/src/lib/reminders.ts) and hands over a list with the
 * local time and the words of each one. This keeps the list, sets one alarm for the next, and shows
 * it, so it works with the app closed and after a restart. Alarms are inexact (the system may move
 * one by some minutes to save battery), so no "exact alarms" permission is needed.
 */
object Reminders {
    private const val CHANNEL = "reminders"
    private const val ID = 4720
    /** A reminder that couldn't be shown in time (phone off) is dropped after this long. */
    private const val LATE_HOURS = 2L
    /** The book of the reminder that opened the app, until the app asks for it. */
    @Volatile var opened: String? = null
    const val EXTRA_BOOK = "flremind_book"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences("flremind", Context.MODE_PRIVATE)
    private fun list(ctx: Context, key: String): List<JSONObject> = try {
        val a = JSONArray(prefs(ctx).getString(key, "[]")); (0 until a.length()).map { a.getJSONObject(it) }
    } catch (e: Exception) { emptyList() }
    private fun put(ctx: Context, key: String, l: List<JSONObject>) = prefs(ctx).edit().putString(key, JSONArray(l).toString()).commit()
    private fun at(e: JSONObject): LocalDateTime? = try { LocalDateTime.parse(e.getString("local")) } catch (x: Exception) { null }

    @Synchronized fun plan(ctx: Context, plan: String, clear: Boolean) {
        val a = JSONArray(plan)
        put(ctx, "plan", (0 until a.length()).map { a.getJSONObject(it) })
        if (clear) { put(ctx, "later", emptyList()); ctx.getSystemService(NotificationManager::class.java).cancel(ID) }
        next(ctx)
    }

    /** Everything still to come: the plan without a day the reader skipped, and the "in an hour" ones. */
    private fun coming(ctx: Context): List<JSONObject> {
        val skip = prefs(ctx).getString("skipDay", "")
        return (list(ctx, "plan").filter { at(it)?.toLocalDate()?.toString() != skip } + list(ctx, "later")).filter { at(it) != null }
    }

    private fun alarm(ctx: Context): PendingIntent = PendingIntent.getBroadcast(ctx, 1, Intent(ctx, ReminderReceiver::class.java).setAction("fire"), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    /** Set the alarm for the next one, or none. */
    private fun next(ctx: Context) {
        val am = ctx.getSystemService(AlarmManager::class.java)
        val now = LocalDateTime.now()
        val t = coming(ctx).mapNotNull { at(it) }.filter { it.isAfter(now) }.minOrNull()
        if (t == null) { am.cancel(alarm(ctx)); return }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), alarm(ctx))
    }

    /** Show what's due (only the latest) and set the next alarm. */
    @Synchronized fun fire(ctx: Context) {
        val now = LocalDateTime.now()
        val due = coming(ctx).filter { !at(it)!!.isAfter(now) }.maxByOrNull { at(it)!! }
        val left = { l: List<JSONObject> -> l.filter { e -> at(e)?.isAfter(now) == true } }
        put(ctx, "plan", left(list(ctx, "plan"))); put(ctx, "later", left(list(ctx, "later")))
        if (due != null && at(due)!!.isAfter(now.minusHours(LATE_HOURS))) show(ctx, due)
        next(ctx)
    }

    @Synchronized fun pressed(ctx: Context, action: String, e: JSONObject) {
        ctx.getSystemService(NotificationManager::class.java).cancel(ID)
        when (action) {
            "next" -> {
                val alt = e.optJSONArray("alt") ?: return
                if (alt.length() == 0) return
                val p = alt.getJSONObject(0); val rest = JSONArray()
                for (i in 1 until alt.length()) rest.put(alt.getJSONObject(i))
                val n = JSONObject(e.toString()).put("alt", rest)
                for (k in listOf("book", "title", "body", "go")) n.put(k, p.optString(k))
                show(ctx, n)
            }
            "later" -> put(ctx, "later", list(ctx, "later") + JSONObject(e.toString()).put("local", LocalDateTime.now().plusHours(1).withNano(0).toString()))
            "skip" -> { prefs(ctx).edit().putString("skipDay", LocalDate.now().toString()).commit(); put(ctx, "later", emptyList()) }
        }
        next(ctx)
    }

    fun enabled(ctx: Context): Boolean {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        channel(nm)
        return nm.areNotificationsEnabled() && nm.getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
    }
    private fun channel(nm: NotificationManager) = nm.createNotificationChannel(NotificationChannel(CHANNEL, "Reading reminders", NotificationManager.IMPORTANCE_DEFAULT))

    fun show(ctx: Context, e: JSONObject) {
        val nm = ctx.getSystemService(NotificationManager::class.java)
        channel(nm)
        val flags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: return
        val open = PendingIntent.getActivity(ctx, 4720, launch.putExtra(EXTRA_BOOK, e.optString("book")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), flags)
        fun button(action: String, label: String, code: Int): Notification.Action {
            val i = Intent(ctx, ReminderReceiver::class.java).setAction(action).putExtra("entry", e.toString())
            return Notification.Action.Builder(null as Icon?, label, PendingIntent.getBroadcast(ctx, code, i, flags)).build()
        }
        val more = (e.optJSONArray("alt")?.length() ?: 0) > 0
        val text = e.optString("body")
        // Android shows three buttons at most; tapping the notification opens the book.
        val n = Notification.Builder(ctx, CHANNEL)
            .setSmallIcon(R.drawable.fl_ic_remind)
            .setContentTitle(e.optString("title")).setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setContentIntent(open).setAutoCancel(true)
            .setCategory(Notification.CATEGORY_REMINDER)
            .addAction(if (more) button("next", "Another one", 2) else Notification.Action.Builder(null as Icon?, e.optString("go", "Read now"), open).build())
            .addAction(button("later", "In an hour", 3))
            .addAction(button("skip", "Not today", 4))
            .build()
        try { nm.notify(ID, n) } catch (x: SecurityException) { /* notifications aren't allowed */ }
    }
    fun dismiss(ctx: Context) = ctx.getSystemService(NotificationManager::class.java).cancel(ID)
}

/** The alarm, the notification's buttons, and restarts, clock changes and app updates (which clear alarms). */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        when (val a = intent.action) {
            "next", "later", "skip" -> Reminders.pressed(ctx, a, try { JSONObject(intent.getStringExtra("entry") ?: "{}") } catch (e: Exception) { return })
            else -> Reminders.fire(ctx)
        }
    }
}
