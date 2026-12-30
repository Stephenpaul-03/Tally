package tally.widgets

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Spinner
import android.widget.TextView
import android.widget.Toast

/** Android launches this Tally activity from its widget picker. */
class TallyWidgetConfiguration : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val id = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID)
    setResult(RESULT_CANCELED)
    if(id == AppWidgetManager.INVALID_APPWIDGET_ID) { finish(); return }
    val workspaces = WidgetData.workspaces(this)
    val prefs = WidgetData.prefs(this)
    val content = LinearLayout(this).apply { orientation=LinearLayout.VERTICAL; val p=(20*resources.displayMetrics.density).toInt(); setPadding(p,p,p,p) }
    fun text(value: String, size: Float) = TextView(this).apply { text=value; textSize=size }
    content.addView(text("Configure Tally widget",25f))
    if(workspaces.isEmpty()) {
      content.addView(text("Open Tally and create a workspace before adding a widget.",16f))
      content.addView(Button(this).apply { text="Close"; setOnClickListener { finish() } })
    } else {
      content.addView(text("Workspace",16f))
      val spinner = Spinner(this)
      spinner.adapter=ArrayAdapter(this,android.R.layout.simple_spinner_dropdown_item,workspaces.map { it.name })
      spinner.setSelection(workspaces.indexOfFirst { it.id == prefs.getString("workspace_$id",null) }.coerceAtLeast(0))
      content.addView(spinner)
      content.addView(text("Choose displayed information",16f))
      val selected = prefs.getString("metrics_$id","0")?.split(",") ?: listOf("0")
      val checks = WidgetData.metrics.mapIndexed { index,label -> CheckBox(this).apply { text=label; isChecked=selected.contains(index.toString()); content.addView(this) } }
      content.addView(text("Privacy: widgets show your financial details outside Tally, even when biometric lock is enabled. Anyone who sees your home screen may read them.",16f))
      val consent=CheckBox(this).apply { text="I understand and want to display this information" }
      content.addView(consent)
      content.addView(Button(this).apply { text="Save widget"; setOnClickListener {
        val metrics=checks.mapIndexedNotNull { index, box -> if(box.isChecked) index else null }
        if(metrics.isEmpty() || !consent.isChecked) { Toast.makeText(this@TallyWidgetConfiguration,"Select at least one item and accept the privacy warning.",Toast.LENGTH_SHORT).show(); return@setOnClickListener }
        prefs.edit().putString("workspace_$id",workspaces[spinner.selectedItemPosition].id).putString("metrics_$id",metrics.joinToString(",")).apply()
        TallyWidgetProvider.update(this@TallyWidgetConfiguration,AppWidgetManager.getInstance(this@TallyWidgetConfiguration),id)
        setResult(RESULT_OK,Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id)); finish()
      } })
    }
    setContentView(ScrollView(this).apply { addView(content) })
  }
}
