package io.github.lin8x.fluidlibrary.flnative

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.os.Bundle

/**
 * What every launcher icon opens (scripts/android-icons.sh). It shows nothing and hands over to AppActivity.
 * Android closes an activity when the launcher entry that opened it is turned off, which is how the icon is
 * changed, so the app itself must not be opened by one of those entries directly.
 */
class OpenActivity : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        startActivity(openApp(this))
        finish()
    }
}

/** Opens the app, or brings it back if it's already open. Still works after the launcher icon changes. */
fun openApp(ctx: Context): Intent = Intent(Intent.ACTION_MAIN)
    .setClassName(ctx.packageName, "${ctx.packageName}.AppActivity")
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
