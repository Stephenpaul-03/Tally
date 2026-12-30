package tally.reminders

import android.app.ActivityManager
import android.app.AlarmManager
import android.os.Build
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReminderDeviceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TallyReminderDevice")

    Function("openExactAlarmSettings") {
      val context = appContext.reactContext ?: return@Function false
      if (Build.VERSION.SDK_INT < 31) return@Function false
      try {
        context.startActivity(Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + context.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
      } catch (_: Exception) { false }
    }

    Function("getStatus") {
      val context = appContext.reactContext ?: return@Function null
      val activity = context.getSystemService(ActivityManager::class.java)
      val alarms = context.getSystemService(AlarmManager::class.java)
      mapOf(
        "backgroundRestricted" to (Build.VERSION.SDK_INT >= 28 && activity?.isBackgroundRestricted == true),
        "exactAlarmsAllowed" to (Build.VERSION.SDK_INT < 31 || alarms?.canScheduleExactAlarms() == true),
        "alarmServiceAvailable" to (alarms != null)
      )
    }
  }
}
