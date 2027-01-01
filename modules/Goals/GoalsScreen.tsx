import { SettingsEntranceItem } from "@/components/animations/SettingsCardEntrance";
import { SettingsAddFab } from "@/modules/Settings/Components/SettingsAddFab";
import { GoalCard, GoalsEmptyCard } from "./GoalCard";
import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import React from "react";
import { Keyboard, Pressable, TextInput as NativeTextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useTheme } from "react-native-paper";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { useBreakpoint } from "@/hooks/use-breakpoints";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { DesignText as Text } from "@/components/DesignText";
import { AlertModal } from "@/components/alert/AlertModal";
import { SettingsPage } from "@/modules/Settings/Components/SettingsPage";
import { SettingsHeader } from "@/modules/Settings/Components/SettingsHeader";
import { useAppSelector } from "@/hooks/Redux";
import { selectActiveWorkspace } from "@/modules/Core/Slices/WorkspaceSlice";
import { EntityEditLayout } from "@/components/EntityEditLayout";
import options from "@/data/management-options.json";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { toast } from "@/components/toast/ToastProvider";
import { adjustGoalProgress, type Goal } from "./model";
import { updateGoals, useGoals } from "./store";
export function GoalsScreen({ planning = false, registerAdd }: { planning?: boolean; registerAdd?: (callback:(()=>void)|null)=>void } = {}) {
  const theme = useTheme<ExtendedMD3Theme>();
  const c = theme.colors;
  const { width, isMobileLayout } = useBreakpoint();
  const { bottom } = useSafeAreaInsets();
  const navigation = useNavigation();
  const workspace = useAppSelector(selectActiveWorkspace);
  const workspaceId = workspace?.id ?? "personal";
  const { goals, error } = useGoals(workspaceId);
  const [editing, setEditing] = React.useState<Goal | "new" | null>(null);
  const [deleting, setDeleting] = React.useState<Goal | null>(null);
  const [name, setName] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [icon, setIcon] = React.useState<string>("target");
  const [color, setColor] = React.useState(options.colors[0]);
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState("");
  const [calendar, setCalendar] = React.useState(false);
  const [calendarMonth, setCalendarMonth] = React.useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = React.useState(new Date().getFullYear());
  const openCalendar = () => {
    Keyboard.dismiss();
    const parsed = new Date(`${date}T12:00:00`);
    const selected = date && Number.isFinite(parsed.getTime()) ? parsed : new Date();
    setCalendarMonth(selected.getMonth());
    setCalendarYear(selected.getFullYear());
    setCalendar(true);
  };
  const [formError, setFormError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const open = (goal: Goal | "new") => {
    setEditing(goal);
    setName(goal === "new" ? "" : goal.name);
    setReason(goal === "new" ? "" : goal.reason);
    setIcon(goal === "new" ? "target" : goal.icon);
    setColor(
      goal === "new"
        ? options.colors.find((c) => !goals.some((g) => g.color === c)) ||
            options.colors[0]
        : goal.color || c.primary,
    );
    setAmount(goal === "new" ? "" : String(goal.target));
    setDate(goal === "new" ? "" : goal.deadline || "");
    setFormError("");
  };
  const save = async () => {
    const target = Number(amount);
    if (
      !name.trim() ||
      !Number.isFinite(target) ||
      target <= 0 ||
      target >= 1e15
    ) {
      setFormError("Enter a name and an amount greater than zero");
      return;
    }
    if (
      date &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(new Date(`${date}T12:00:00`).getTime()) ||
        new Date(`${date}T12:00:00`).toISOString().slice(0, 10) !== date)
    ) {
      setFormError("Use a valid date in YYYY-MM-DD format");
      return;
    }
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const old = editing !== "new" ? editing : null;
      const goal: Goal = {
        id:
          old?.id ||
          `goal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        workspaceId,
        name: name.trim().slice(0, 60),
        reason: reason.trim().slice(0, 300),
        icon,
        color,
        target,
        saved: old?.saved ?? 0,
        currencyCode: old?.currencyCode || workspace?.currencyCode || "INR",
        currencySymbol: old?.currencySymbol || workspace?.currencySymbol || "₹",
        deadline: date || undefined,
        createdAt: old?.createdAt || now,
        updatedAt: now,
      };
      await updateGoals((all) => [
        ...all.filter((g) => g.id !== goal.id),
        goal,
      ]);
      setEditing(null);
      toast.success("Goal saved");
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Could not save goal");
    } finally {
      setBusy(false);
    }
  };
  const [progressGoalId, setProgressGoalId] = React.useState<string | null>(null);
  const openRef=React.useRef(open);
  openRef.current=open;
  React.useEffect(()=>{ if(!registerAdd)return; registerAdd(()=>openRef.current("new")); return ()=>registerAdd(null); },[registerAdd]);
  const iconGrid = {
    columns: 6,
    itemSize: 44,
    iconSize: 22,
    spacing: 10,
    edgeInset: 2,
  };
  const allIcons = [
    ...new Set([
      ...options.categoryIcons,
      ...options.accountIcons,
      ...options.fallbackCategoryIcons,
    ]),
  ];
  const closeEditor = () => {
    if (calendar) { setCalendar(false); return; }
    if (!busy) {
      setEditing(null);
      setCalendar(false);
    }
  };
  return (
    <SettingsPage planning={planning} style={{ backgroundColor: c.background }}>
      {!planning && <SettingsHeader
        title="Goals" compactTitle={planning}
        onBack={planning ? undefined : () => navigation.goBack()}
      />}
      <KeyboardAwareScrollView bottomOffset={16} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 16, paddingTop: planning ? 8 : 16, gap: 14, paddingBottom: 96,
          justifyContent: goals.length ? "flex-start" : "center", flexDirection: goals.length ? "row" : "column",
          flexWrap: goals.length ? "wrap" : "nowrap" }}
      >
        {!!error && <Text style={{ width: "100%", color: c.error }}>{error}</Text>}
        {!goals.length && <SettingsEntranceItem index={0} style={{ width: "100%" }}><GoalsEmptyCard active={!editing && !deleting} onCreate={planning ? undefined : () => open("new")} /></SettingsEntranceItem>}
        {goals.map((goal, index) =>
          <SettingsEntranceItem key={goal.id} index={index} style={{ width: planning ? (width - 46) / 2 : width - 32 }}>
          <GoalCard goal={goal} square={planning} onEdit={() => open(goal)} progressOpen={progressGoalId === goal.id}
            onProgress={() => setProgressGoalId(current => current === goal.id ? null : goal.id)}
            progressDrawer={<InlineGoalProgress goal={goal}
              onComplete={() => setProgressGoalId(current => current === goal.id ? null : current)} />} />
          </SettingsEntranceItem>
        )}
      </KeyboardAwareScrollView>
      {!planning && <SettingsAddFab label="Add goal" onPress={() => open("new")} />}
      <EntityEditLayout
        presentation="modal"
        visible={Boolean(editing)}
        dismissable={!busy && !calendar}
        disabled={busy}
        localName={name}
        localIcon={icon}
        localColor={color}
        onChangeName={setName}
        onChangeIcon={setIcon}
        onChangeColor={setColor}
        allColors={options.colors}
        allIcons={allIcons}
        iconGrid={iconGrid}
        pickerLayout="columns"
        nameLimit={60}
        nameLabel="Goal name"
        namePlaceholder="e.g. Emergency fund"
        emptyPreviewLabel="Your goal"
        headerSubtitle={
          editing === "new"
            ? "Give your goal a name and a look"
            : "Make this goal yours"
        }
        canSubmit={!busy && !!name.trim() && Number(amount) > 0}
        isEditing={editing !== "new"}
        submitLabelCreate="Create goal"
        submitLabelEdit="Save goal"
        onSubmit={save}
        onBack={closeEditor}
        theme={theme}
        background={c.background}
        deleteAccessory={
          editing && editing !== "new" ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete goal"
              onPress={() => {
                setDeleting(editing);
                setEditing(null);
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: c.errorContainer,
              }}
            >
              <Icon name="delete-outline" size={21} color={c.error} />
            </Pressable>
          ) : undefined
        }
        afterNameFields={
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
              <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
                <Text style={{ color: c.onSurface, fontWeight: "700", fontSize: 14 }}>Target amount</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8, height: 48, paddingHorizontal: 14, borderRadius: 24, backgroundColor: tonalButtonSurface(theme) }}>
                  <Text style={{ color: c.onSurfaceVariant }}>{editing && editing !== "new" ? editing.currencySymbol : workspace?.currencySymbol || "₹"}</Text>
                  <NativeTextInput accessibilityLabel="Goal target amount" editable={!busy} value={amount} onChangeText={setAmount}
                    keyboardType="decimal-pad" placeholder="Amount" placeholderTextColor={c.onSurfaceVariant}
                    style={{ flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 0, color: c.onSurface }} />
                </View>
              </View>
              <View style={{ flex: 1, minWidth: 0, gap: 8 }}>
                <Text style={{ color: c.onSurface, fontWeight: "700", fontSize: 14 }}>Target date</Text>
                <View style={{ flexDirection: "row", alignItems: "center", height: 48, borderRadius: 24, backgroundColor: tonalButtonSurface(theme), overflow: "hidden" }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={date ? `Change target date, ${date}` : "Choose optional target date"} disabled={busy} onPress={openCalendar}
                    style={({ pressed }) => ({ flex: 1, minWidth: 0, height: 48, flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 14, paddingRight: date ? 0 : 14, opacity: pressed ? 0.65 : 1 })}>
                    <Icon name="calendar-blank-outline" size={18} color={c.onSurfaceVariant} />
                    <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 13, color: date ? c.onSurface : c.onSurfaceVariant }}>{date ? new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "2-digit" }) : "Optional"}</Text>
                  </Pressable>
                  {date ? <Pressable accessibilityRole="button" accessibilityLabel="Clear target date" disabled={busy} onPress={() => setDate("")} style={{ width: 44, height: 48, alignItems: "center", justifyContent: "center" }}><Icon name="close" size={16} color={c.onSurfaceVariant} /></Pressable> : null}
                </View>
              </View>
            </View>
            {!!formError && <Text accessibilityRole="alert" style={{ color: c.error }}>{formError}</Text>}
          </View>
        }
      />
      <InlineDatePicker visible={calendar} onDismiss={() => setCalendar(false)} date={date} onDateChange={setDate}
        isMobileLayout={isMobileLayout} width={width} bottom={bottom} calendarMonth={calendarMonth} calendarYear={calendarYear}
        onMonthChange={setCalendarMonth} onYearChange={setCalendarYear} showSummaryCard />
      <AlertModal
        isOpen={Boolean(deleting)}
        title="Delete goal?"
        message="This removes the goal and its recorded progress. Your transactions stay unchanged."
        destructive
        confirmLabel="Delete"
        cancelLabel="Keep goal"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            await updateGoals((all) =>
              all.filter((g) => g.id !== deleting?.id),
            );
            setDeleting(null);
          } catch {
            toast.error("Could not delete goal. Try again.");
          }
        }}
      />
    </SettingsPage>
  );
}

function InlineGoalProgress({ goal, onComplete }: { goal: Goal; onComplete: () => void }) {
  const theme=useTheme<ExtendedMD3Theme>(),c=theme.colors;
  const [amount,setAmount]=React.useState("");
  const [busy,setBusy]=React.useState(false);
  const lock=React.useRef(false);
  const valid=!!amount.trim() && Number.isFinite(Number(amount)) && Number(amount)>0;
  const apply=async(direction:"add"|"remove")=>{
    if(!valid||lock.current)return;
    lock.current=true;setBusy(true);
    try { await updateGoals(all=>all.map(item=>item.id===goal.id?{...item,saved:adjustGoalProgress(item.saved,Number(amount),direction),updatedAt:new Date().toISOString()}:item));setAmount("");Keyboard.dismiss();onComplete(); }
    catch(error){toast.error(error instanceof Error?error.message:"Could not update progress");}
    finally{lock.current=false;setBusy(false);}
  };
  const control=(direction:"add"|"remove")=><Pressable accessibilityRole="button" accessibilityLabel={direction==="add"?"Add goal progress":"Remove goal progress"} onPress={()=>void apply(direction)} disabled={!valid||busy} style={{flex:1,minWidth:0,minHeight:38,borderRadius:19,backgroundColor:c.surfaceVariant,flexDirection:"row",gap:4,alignItems:"center",justifyContent:"center",opacity:valid&&!busy?1:0.45}}><Icon name={direction==="add"?"plus":"minus"} size={17} color={c.onSurface}/><Text style={{fontSize:12,fontWeight:"700",color:c.onSurface}}>{direction==="add"?"Add":"Remove"}</Text></Pressable>;
  return <View style={{ gap: 8 }}>
    <NativeTextInput accessibilityLabel="Goal progress amount" keyboardType="decimal-pad" returnKeyType="done" placeholder={goal.currencySymbol+" Amount"} placeholderTextColor={c.onSurfaceVariant} value={amount} onChangeText={setAmount} onSubmitEditing={()=>void apply("add")} editable={!busy} style={{minWidth:0,height:40,paddingHorizontal:10,textAlign:"center",borderRadius:20,backgroundColor:c.surfaceVariant,color:c.onSurface,fontSize:16,fontFamily:"Figtree-700"}}/>
    <View style={{ flexDirection: "row", gap: 8 }}>
      {control("remove")}{control("add")}
    </View>
    <Text style={{ color: c.onSurfaceVariant, fontSize: 10, lineHeight: 14, textAlign: "center" }}>
      Updates this goal only. Your balances and transactions stay the same.
    </Text>
  </View>;
}
