package tally.widgets
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
class TallyWidgetsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("TallyWidgets")
    AsyncFunction("refresh") {
      appContext.reactContext?.let { TallyWidgetProvider.refresh(it) }
    }
  }
}
