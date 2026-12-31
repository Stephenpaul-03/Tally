package tally.widgets

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.os.Bundle
import android.util.TypedValue
import android.widget.RemoteViews
import java.io.File
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Currency
import java.util.Date
import java.util.Locale

internal data class WidgetWorkspace(val id: String, val name: String, val currency: String)
internal object WidgetData {
  val metrics = listOf("Available balance", "Monthly income", "Monthly expenses", "Remaining budget")
  fun prefs(context: Context) = context.getSharedPreferences("tally_widgets", Context.MODE_PRIVATE)
  fun db(context: Context): SQLiteDatabase = SQLiteDatabase.openDatabase(
    File(context.filesDir, "SQLite/finance.db").path, null, SQLiteDatabase.OPEN_READONLY
  )
  fun workspaces(context: Context): List<WidgetWorkspace> = try {
    db(context).use { db ->
      db.rawQuery("SELECT id,name,currency_code FROM workspaces ORDER BY name", null).use { cursor ->
        buildList { while(cursor.moveToNext()) add(WidgetWorkspace(cursor.getString(0),cursor.getString(1),cursor.getString(2))) }
      }
    }
  } catch (_: Exception) { emptyList() }

  fun values(context: Context, workspace: WidgetWorkspace): List<String> {
    val month = SimpleDateFormat("yyyy-MM", Locale.US).format(Date())
    val format = NumberFormat.getCurrencyInstance().apply { currency = Currency.getInstance(workspace.currency) }
    return db(context).use { database ->
      fun sum(type: String, monthly: Boolean): Double {
        val args = mutableListOf(workspace.id, type, workspace.currency, workspace.currency)
        if (monthly) args.add("$month%")
        return database.rawQuery("SELECT COALESCE(SUM(ABS(amount)),0) FROM transactions WHERE workspace_id=? AND type=? AND COALESCE(currency_code,?)=? AND is_deleted=0" + if (monthly) " AND date LIKE ?" else "",args.toTypedArray()).use { cursor ->
          if(cursor.moveToFirst()) cursor.getDouble(0) else 0.0
        }
      }
      val income = sum("income",true)
      val expenses = sum("expense",true)
      val budget = database.rawQuery("SELECT COALESCE(SUM(b.amount),0) FROM category_budgets b JOIN categories c ON c.id=b.category_id AND c.workspace_id=b.workspace_id WHERE b.workspace_id=? AND c.is_deleted=0 AND c.type='expense'",arrayOf(workspace.id)).use { cursor -> if(cursor.moveToFirst()) cursor.getDouble(0) else 0.0 }
      listOf(format.format(sum("income",false)-sum("expense",false)),format.format(income),format.format(expenses),if(budget>0)format.format(budget-expenses) else "Not set")
    }
  }
}

class TallyWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { update(context, manager, it) }
  }
  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    update(context, manager, id)
  }
  override fun onDeleted(context: Context, ids: IntArray) {
    val editor = WidgetData.prefs(context).edit()
    ids.forEach { editor.remove("workspace_$it").remove("metrics_$it") }
    editor.apply()
  }
  companion object {
    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      manager.getAppWidgetIds(ComponentName(context,TallyWidgetProvider::class.java)).forEach { update(context,manager,it) }
    }
    fun update(context: Context, manager: AppWidgetManager, id: Int) {
      val prefs = WidgetData.prefs(context)
      val savedId = prefs.getString("workspace_$id",null)
      val workspace = WidgetData.workspaces(context).find { it.id == savedId }
      val selection = prefs.getString("metrics_$id","0")?.split(",")?.mapNotNull { it.toIntOrNull() }?.filter { it in WidgetData.metrics.indices } ?: listOf(0)
      val views = RemoteViews(context.packageName,R.layout.tally_widget)
      val options = manager.getAppWidgetOptions(id)
      val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,100)
      val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,160)
      views.setTextViewText(R.id.tally_widget_title,workspace?.let { "Tally · " + it.name } ?: "Tally")
      val values = workspace?.let { runCatching { WidgetData.values(context,it) }.getOrNull() }
      val selected = selection.ifEmpty { listOf(0) }
      val primary = selected.first()
      val metric = if (values != null) WidgetData.metrics[primary] else ""
      val amount = if (values != null) values[primary] else if (savedId == null) "Configure Tally" else "Unavailable"
      views.setTextViewText(R.id.tally_widget_metric,metric)
      views.setTextViewText(R.id.tally_widget_amount,amount)
      views.setTextViewTextSize(R.id.tally_widget_amount,TypedValue.COMPLEX_UNIT_SP,if(width<140) 15f else if(width<220) 22f else 28f)
      val remaining = if(values != null) selected.drop(1).map { WidgetData.metrics[it] + "   " + values[it] } else emptyList()
      val capacity = ((height-94)/18).coerceIn(0,3)
      val display = if(remaining.size <= capacity) remaining else if(capacity>0) remaining.take(capacity-1) + "+${remaining.size-capacity+1} more · resize" else emptyList()
      views.setTextViewText(R.id.tally_widget_values,display.joinToString("\n"))
      val intent = if (workspace == null) android.content.Intent(context,TallyWidgetConfiguration::class.java).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id) else context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (intent != null) views.setOnClickPendingIntent(R.id.tally_widget_root,PendingIntent.getActivity(context,id,intent,PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      manager.updateAppWidget(id,views)
    }
  }
}
