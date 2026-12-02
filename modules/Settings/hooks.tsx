import { toast } from "@/components/toast/ToastProvider";
import { useAppDispatch } from "@/hooks/Redux";
import { useAddonPrefs } from "@/hooks/use-addon-prefs";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useThemeMode } from "@/hooks/use-theme-mode";
import { clearAllTransactionsAsync } from "@/modules/Core/Slices/TransactionSlice";
import {
  DailyFinanceReminderFrequency,
  DailyFinanceReminderTone,
  canScheduleReminders,
  MonthlyInsightTiming,
  NotificationPermissionRequiredError,
  NotificationPermissionStatus,
  useNotifications,
} from "@/src/services/notifications";
import { THEME_PRESETS, type ThemeId } from "@/theme/presets";
import { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import type { ModeOption } from "./Modals/AppearanceModal";

type NotificationAction = "enable" | "permission";

export function useSettings() {
  const dispatch = useAppDispatch();
  const notifications = useNotifications();

  const { themeId, setThemeId, trueBlack, setTrueBlack } = useAppTheme();
  const {
    guidedChatEnabled,
    betterAnalyticsEnabled,
    interactionHintsEnabled,
    labsNoticeDismissed,
    insightsCardOrder,
    setGuidedChatEnabled,
    setBetterAnalyticsEnabled,
    setInteractionHintsEnabled,
    setLabsNoticeDismissed,
    setInsightsCardOrder,
  } = useAddonPrefs();
  const { mode, isFollowingSystem, setMode, resetToSystem } = useThemeMode();
  const [notificationPrompt, setNotificationPrompt] = useState<NotificationAction | null>(null);
  const resumeAfterPermission = useRef<NotificationAction | null>(null);
  const [testingReminder, setTestingReminder] = useState(false);
  const { permission, reminderReadiness, setDailyReminderEnabled, sendTestDailyFinanceReminder } = notifications;

  useEffect(() => {
    if (permission.status !== NotificationPermissionStatus.Granted || !resumeAfterPermission.current) return;
    const action = resumeAfterPermission.current;
    resumeAfterPermission.current = null;
    const resume = async () => {
      try {
        if (action === "enable") {
          await setDailyReminderEnabled(true);
          toast.success("Daily reminder turned on");
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Couldn't finish reminder setup");
      }
    };
    void resume();
  }, [permission.status, setDailyReminderEnabled]);

  const activeModeId: ModeOption = isFollowingSystem ? "system" : mode;
  const dailyReminderConfig = notifications.dailyFinanceReminder.config;
  const monthlyInsightConfig = notifications.monthlyInsightPrompt.config;
  const dailyReminderTimes = dailyReminderConfig.reminders.map((reminder) => {
    const date = new Date();
    date.setHours(reminder.hour, reminder.minute, 0, 0);

    return {
      formattedTime: date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
      selectedTime: date,
    };
  });
  const monthlyInsightTime = (() => {
    const date = new Date();
    date.setHours(monthlyInsightConfig.hour, monthlyInsightConfig.minute, 0, 0);
    return {
      formattedTime: date.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      }),
      selectedTime: date,
    };
  })();

  const handleModeSelect = (id: ModeOption) => {
    if (id === "system") resetToSystem();
    else setMode(id);
  };

  const handleBack = () => {
    // Screens using this hook own their navigation. Keep this legacy return
    // value inert so modal portals can use settings state safely.
  };

  const handleClearAllTransactions = () => {
    Alert.alert(
      "Clear All Transactions",
      "Are you sure you want to delete all transactions? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            dispatch(clearAllTransactionsAsync());
            toast.success("All transactions cleared");
          },
        },
      ],
    );
  };

  const themeOptions = Object.entries(THEME_PRESETS) as [
    ThemeId,
    (typeof THEME_PRESETS)[ThemeId],
  ][];

  const handleDailyReminderToggle = async (enabled: boolean) => {
    try {
      if (!enabled) resumeAfterPermission.current = null;
      await setDailyReminderEnabled(enabled);
      toast.success(
        enabled ? "Daily reminder turned on" : "Daily reminder turned off",
      );
    } catch (error) {
      if (error instanceof NotificationPermissionRequiredError) setNotificationPrompt("enable");
      toast.error(error instanceof Error ? error.message : "Couldn't update daily reminder");
    }
  };

  const handleMonthlyInsightToggle = async (enabled: boolean) => {
    try {
      const result = await notifications.updateMonthlyInsightPrompt({
        enabled,
      });
      if (enabled && !result.config.enabled) {
        toast.info("Notifications are off");
        return result.config.enabled;
      }
      toast.success(
        enabled ? "Monthly insights turned on" : "Monthly insights turned off",
      );
      return result.config.enabled;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update monthly insights");
      return monthlyInsightConfig.enabled;
    }
  };

  const handleDailyReminderTimeChange = async (
    time: {
      hour: number;
      minute: number;
    },
    index = 0,
  ) => {
    try {
      await notifications.setDailyReminderTime(time, index);
      toast.success("Reminder time updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update reminder time");
    }
  };

  const getFrequencyForWeekdays = (weekdays: number[]) => {
    const normalized = [...weekdays].sort((a, b) => a - b).join(",");

    if (normalized === "1,2,3,4,5,6,7") {
      return DailyFinanceReminderFrequency.Daily;
    }

    if (normalized === "2,3,4,5,6") {
      return DailyFinanceReminderFrequency.Weekdays;
    }

    if (normalized === "1,7") {
      return DailyFinanceReminderFrequency.Weekends;
    }

    return dailyReminderConfig.frequency;
  };

  const handleDailyReminderWeekdaysChange = async (weekdays: number[]) => {
    try {
      await notifications.updateDailyFinanceReminder({
        weekdays,
        frequency: getFrequencyForWeekdays(weekdays),
      });
      toast.success("Reminder days updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update reminder days");
    }
  };

  const handleDailyReminderToneChange = async (
    tone: DailyFinanceReminderTone,
  ) => {
    try {
      await notifications.updateDailyFinanceReminder({
        tone,
      });
      toast.success("Reminder tone updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update reminder tone");
    }
  };

  const handleQuietHoursChange = async (
    quietHours: typeof dailyReminderConfig.quietHours,
  ) => {
    try {
      await notifications.updateDailyFinanceReminder({
        quietHours,
      });
      toast.success("Quiet hours updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update quiet hours");
    }
  };

  const handleMonthlyInsightTimeChange = async (time: {
    hour: number;
    minute: number;
  }) => {
    try {
      const result = await notifications.updateMonthlyInsightPrompt({
        hour: time.hour,
        minute: time.minute,
      });
      if (monthlyInsightConfig.enabled && !result.config.enabled) {
        toast.info("Notifications are off");
        return;
      }
      toast.success("Monthly insight time updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update monthly insight time");
    }
  };

  const handleMonthlyInsightTimingChange = async (
    timing: MonthlyInsightTiming,
  ) => {
    try {
      const result = await notifications.updateMonthlyInsightPrompt({
        timing,
      });
      if (monthlyInsightConfig.enabled && !result.config.enabled) {
        toast.info("Notifications are off");
        return;
      }
      toast.success("Monthly insight timing updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update monthly insight timing");
    }
  };

  const handleAddDailyReminderTime = async () => {
    try {
      await notifications.addDailyReminderTime();
      toast.success("Reminder added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't add reminder");
    }
  };

  const handleRemoveDailyReminderTime = async (index: number) => {
    try {
      await notifications.removeDailyReminderTime(index);
      toast.success("Reminder removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove reminder");
    }
  };

  const handleTestDailyReminder = async () => {
    if (testingReminder || !canScheduleReminders(reminderReadiness)) return;
    setTestingReminder(true);
    try {
      const notificationId = await sendTestDailyFinanceReminder();
      if (!notificationId) {
        toast.error("Notifications are off. Allow notifications for Tally in system settings.");
        return;
      }
      toast.info("Test scheduled. Check your notification shade in a few seconds.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't schedule a test notification");
    } finally {
      setTestingReminder(false);
    }
  };

  const handleNotificationPermissionPress = async () => {
    try {
      if (reminderReadiness.status === "checking") return;
      if (reminderReadiness.status !== "ready" && reminderReadiness.status !== "permission") {
        toast.info(reminderReadiness.message);
        if (reminderReadiness.status !== "approximate") {
          await notifications.openSystemSettings(reminderReadiness.status === "background" || reminderReadiness.status === "scheduler");
        }
        return;
      }
      const permission = await notifications.ensurePermissions({
        openSettingsOnDeny: false,
        promptIfNeeded: true,
      });

      if (permission.status === NotificationPermissionStatus.Granted) {
        await notifications.refreshPermissionStatus();
        if (notifications.permission.status === NotificationPermissionStatus.Granted) await notifications.openSystemSettings();
        else toast.success("Notifications allowed");
      } else {
        toast.info("Notifications are off. Allow notifications for Tally in system settings.");
        setNotificationPrompt("permission");
      }
    } catch {
      toast.error("Couldn't update notification permission");
    }
  };

  const handleRequestNotificationAccessAgain = async () => {
    resumeAfterPermission.current = notificationPrompt;
    setNotificationPrompt(null);
    try {
      await notifications.openSystemSettings();
    } catch {
      resumeAfterPermission.current = null;
      toast.error("Couldn't open notification settings");
    }
  };

  const handleGuidedChatToggle = (enabled: boolean) => {
    setGuidedChatEnabled(enabled);
    toast.success(enabled ? "Ask Tally turned on" : "Ask Tally turned off");
  };

  const handleBetterAnalyticsToggle = (enabled: boolean) => {
    setBetterAnalyticsEnabled(enabled);
    toast.success(
      enabled ? "Better Analytics turned on" : "Better Analytics turned off",
    );
  };


  const handleInteractionHintsToggle = (enabled: boolean) => {
    setInteractionHintsEnabled(enabled);
    toast.success(
      enabled ? "Interaction hints turned on" : "Interaction hints turned off",
    );
  };

  return {
    themeId,
    setThemeId,
    themeOptions,
    activeModeId,
    handleModeSelect,
    handleBack,
    handleClearAllTransactions,
    dailyReminderEnabled: dailyReminderConfig.enabled,
    dailyReminderTimes,
    dailyReminderWeekdays: dailyReminderConfig.weekdays,
    dailyReminderTone: dailyReminderConfig.tone,
    dailyReminderQuietHours: dailyReminderConfig.quietHours,
    monthlyInsightEnabled: monthlyInsightConfig.enabled,
    monthlyInsightTiming: monthlyInsightConfig.timing,
    monthlyInsightTime,
    handleDailyReminderToggle,
    handleMonthlyInsightToggle,
    handleDailyReminderTimeChange,
    handleDailyReminderWeekdaysChange,
    handleDailyReminderToneChange,
    handleQuietHoursChange,
    handleTestDailyReminder,
    handleNotificationPermissionPress,
    handleMonthlyInsightTimeChange,
    handleMonthlyInsightTimingChange,
    handleAddDailyReminderTime,
    handleRemoveDailyReminderTime,
    notificationAccessPromptOpen: notificationPrompt !== null,
    reminderReadiness,
    testingReminder,
    dismissNotificationAccessPrompt: () => setNotificationPrompt(null),
    handleRequestNotificationAccessAgain,
    guidedChatEnabled,
    handleGuidedChatToggle,
    betterAnalyticsEnabled,
    handleBetterAnalyticsToggle,
    interactionHintsEnabled,
    handleInteractionHintsToggle,
    trueBlack,
    setTrueBlack,
    labsNoticeDismissed,
    setLabsNoticeDismissed,
    insightsCardOrder,
    setInsightsCardOrder,
  };
}
