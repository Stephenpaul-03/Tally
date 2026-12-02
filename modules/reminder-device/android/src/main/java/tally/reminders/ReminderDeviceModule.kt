package tally.reminders

import android.app.ActivityManager
import android.app.AlarmManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ReminderDeviceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TallyReminderDevice")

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
