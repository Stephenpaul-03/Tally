import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";
import { store } from "@/modules/Core/Store";
const widgets = Platform.OS === "android" ? requireOptionalNativeModule<{refresh(): Promise<void>}>("TallyWidgets") : null;
export function attachWidgetRefresh() {
  if (!widgets) return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previous = store.getState();
  const refresh = () => {
    clearTimeout(timer);
    timer = setTimeout(()=> { void widgets.refresh().catch(()=>{}); }, 350);
  };
  refresh();
  const unsubscribe = store.subscribe(()=>{
    const next=store.getState();
    if (next.transactions.transactions!==previous.transactions.transactions || next.transactions.categoryBudgets!==previous.transactions.categoryBudgets || next.workspace!==previous.workspace) refresh();
    previous=next;
  });
  return ()=> { clearTimeout(timer); unsubscribe(); };
}
