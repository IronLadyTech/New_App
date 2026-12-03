package expo.modules.smsuserconsent

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat
import com.google.android.gms.auth.api.phone.SmsRetriever
import com.google.android.gms.common.api.CommonStatusCodes
import com.google.android.gms.common.api.Status
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Google's SMS User Consent: when an SMS with a code arrives (any sender, even one the SMS app
 * files as spam), Android asks "Allow Iron Lady to read this message?". One tap and the app
 * gets the message, takes the 6-digit code from it and sends it to JS ("onCode").
 * Listens for 5 minutes after start(), the window Google allows.
 */
class SmsUserConsentModule : Module() {
  private var receiver: BroadcastReceiver? = null

  override fun definition() = ModuleDefinition {
    Name("SmsUserConsent")

    Events("onCode")

    Function("start") { start() }

    Function("stop") { stop() }

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST_CODE) return@OnActivityResult
      if (payload.resultCode == Activity.RESULT_OK) {
        val message = payload.data?.getStringExtra(SmsRetriever.EXTRA_SMS_MESSAGE).orEmpty()
        val code = CODE.find(message)?.groupValues?.get(1)
        if (code != null) sendEvent("onCode", mapOf("code" to code))
      }
      stop()
    }

    OnDestroy { stop() }
  }

  private fun start() {
    val context = appContext.reactContext ?: return
    stop()
    SmsRetriever.getClient(context).startSmsUserConsent(null)
    val r = object : BroadcastReceiver() {
      override fun onReceive(c: Context, intent: Intent) {
        if (intent.action != SmsRetriever.SMS_RETRIEVED_ACTION) return
        val extras = intent.extras ?: return
        @Suppress("DEPRECATION")
        val status = extras.get(SmsRetriever.EXTRA_STATUS) as? Status ?: return
        if (status.statusCode != CommonStatusCodes.SUCCESS) return
        @Suppress("DEPRECATION")
        val consent = extras.getParcelable<Intent>(SmsRetriever.EXTRA_CONSENT_INTENT) ?: return
        // Only start Google's own consent screen, with no URI permissions attached.
        val target = consent.resolveActivity(c.packageManager) ?: return
        val uriFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        if (target.packageName != "com.google.android.gms" || (consent.flags and uriFlags) != 0) return
        try {
          appContext.currentActivity?.startActivityForResult(consent, REQUEST_CODE)
        } catch (_: Exception) {
          // No activity on screen: she types the code instead.
        }
      }
    }
    ContextCompat.registerReceiver(
      context,
      r,
      IntentFilter(SmsRetriever.SMS_RETRIEVED_ACTION),
      SmsRetriever.SEND_PERMISSION,
      null,
      ContextCompat.RECEIVER_EXPORTED
    )
    receiver = r
  }

  private fun stop() {
    val r = receiver ?: return
    receiver = null
    try {
      appContext.reactContext?.unregisterReceiver(r)
    } catch (_: Exception) {
    }
  }

  companion object {
    private const val REQUEST_CODE = 4711
    private val CODE = Regex("(?<!\\d)(\\d{6})(?!\\d)")
  }
}
