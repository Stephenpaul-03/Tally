import { applicationId } from "expo-application";
import { Linking, Platform } from "react-native";
import reminderCopyCatalog from "./daily-reminder-copy.json";

import {
  cancelScheduledNotificationIdsAsync,
  configureNotificationCategoriesAsync,
  configureForegroundPresentation,
  configureNotificationChannelsAsync,
  getAllScheduledNotificationIdsAsync,
  getLastNotificationResponseEnvelopeAsync,
  getPermissionsSnapshotAsync,
  getReminderSchedulingReadiness,
  openExactAlarmSettings,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  subscribeToNotificationReceipts,
  subscribeToNotificationResponses,
} from "./notification.scheduler";
import { notificationStorage } from "./notification.storage";
import { handleNotificationResponse } from "./notification.handlers";
import {
  DailyFinanceReminderFrequency,
  DailyFinanceReminderTone,
  DEFAULT_DAILY_FINANCE_REMINDER,
  canScheduleReminders,
  MonthlyInsightTiming,
  NotificationChannelId,
  NotificationPermissionStatus,
  NotificationType,
  type DailyFinanceReminderConfig,
  type DailyFinanceReminderPayload,
  type MonthlyInsightPromptConfig,
  type MonthlyInsightPromptPayload,
  type NativePermissionSnapshot,
  type NotificationPermissionResult,
  type NotificationResponseEnvelope,
  type NotificationsStateSnapshot,
  type NotificationScheduleRecord,
  type QuietHoursConfig,
  type ReminderReadiness,
  type ReminderTime,
  type SchedulerNotificationContent,
  type StoredNotificationPreference,
} from "./notification.types";

const MONTHLY_PROMPT_WINDOW = 12;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
const DAILY_REMINDER_COPY = reminderCopyCatalog as Record<
  DailyFinanceReminderTone,
  readonly { title: string; body: string }[]
>;

function createSnapshot(reminderReadiness: ReminderReadiness): NotificationsStateSnapshot {
  return {
    dailyFinanceReminder: notificationStorage.getDailyFinanceReminder(),
    monthlyInsightPrompt: notificationStorage.getMonthlyInsightPrompt(),
    permission: notificationStorage.getPermissionSnapshot(),
    reminderReadiness,
  };
}

function assertValidTime(hour: number, minute: number) {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error("Notification time must use a valid 24-hour clock value.");
  }
}

function withUpdatedReminderTime(
  reminders: ReminderTime[],
  index: number,
  time: ReminderTime,
) {
  return reminders.map((reminder, reminderIndex) =>
    reminderIndex === index ? time : reminder,
  );
}

function withoutReminderTime(reminders: ReminderTime[], index: number) {
  if (reminders.length <= 1 || index < 0 || index >= reminders.length) {
    return reminders;
  }

  return reminders.filter((_, reminderIndex) => reminderIndex !== index);
}

function mapNativePermissionToResult(
  permission: NativePermissionSnapshot,
): NotificationPermissionResult {
  switch (permission.status) {
    case "granted":
      return {
        canAskAgain: permission.canAskAgain,
        status: NotificationPermissionStatus.Granted,
      };
    case "denied":
      return {
        canAskAgain: permission.canAskAgain,
        status: NotificationPermissionStatus.Denied,
      };
    default:
      return {
        canAskAgain: permission.canAskAgain,
        status: NotificationPermissionStatus.Undetermined,
      };
  }
}

function buildDailyReminderContent(
  config: DailyFinanceReminderConfig,
): SchedulerNotificationContent {
  const messages =
    DAILY_REMINDER_COPY[config.tone] ??
    DAILY_REMINDER_COPY[DailyFinanceReminderTone.Gentle];
  const copy = messages[Math.floor(Math.random() * messages.length)];
  const payload: DailyFinanceReminderPayload = {
    createdAt: new Date().toISOString(),
    type: NotificationType.DailyFinanceReminder,
  };

  return {
    body: copy?.body ?? "A moment to log today's spending.",
    channelId: NotificationChannelId.Reminders,
    data: payload,
    title: copy?.title ?? "Tally reminder",
  };
}

function buildMonthlyInsightContent(
  date: Date,
  timing: MonthlyInsightTiming,
): SchedulerNotificationContent {
  const payload: MonthlyInsightPromptPayload = {
    createdAt: new Date().toISOString(),
    month: date.getMonth(),
    timing,
    type: NotificationType.MonthlyInsightPrompt,
    year: date.getFullYear(),
  };

  return {
    body: "A calm look at your spending story is ready when you are.",
    channelId: NotificationChannelId.Insights,
    data: payload,
    title: `Ready to review ${MONTH_NAMES[date.getMonth()]}?`,
  };
}

function toMinutes(hour: number, minute: number) {
  return hour * 60 + minute;
}

function isTimeInQuietHours(
  time: ReminderTime,
  quietHours: QuietHoursConfig,
) {
  if (!quietHours.enabled) return false;
  const current = toMinutes(time.hour, time.minute);
  const start = toMinutes(quietHours.startHour, quietHours.startMinute);
  const end = toMinutes(quietHours.endHour, quietHours.endMinute);

  if (start === end) return false;
  if (start < end) return current >= start && current < end;
  return current >= start || current < end;
}

function moveDateOutOfQuietHours(date: Date, quietHours: QuietHoursConfig) {
  if (
    !isTimeInQuietHours(
      { hour: date.getHours(), minute: date.getMinutes() },
      quietHours,
    )
  ) {
    return date;
  }

  const next = new Date(date);
  next.setHours(quietHours.endHour, quietHours.endMinute, 0, 0);

  if (next.getTime() <= date.getTime()) {
    next.setDate(next.getDate() + 1);
  }

  return next;
}

function buildScheduleRecord(
  ids: string[],
  windowEndAt?: string,
): NotificationScheduleRecord {
  return {
    ids,
    scheduledAt: new Date().toISOString(),
    windowEndAt,
  };
}

function buildUpcomingMonthlyDates(
  config: MonthlyInsightPromptConfig,
  monthsAhead = MONTHLY_PROMPT_WINDOW,
) {
  const now = new Date();
  const dates: Date[] = [];
  let cursor = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

  while (dates.length < monthsAhead) {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const target =
      config.timing === MonthlyInsightTiming.StartOfMonth
        ? new Date(year, month, 1, config.hour, config.minute, 0, 0)
        : new Date(year, month + 1, 0, config.hour, config.minute, 0, 0);

    if (target.getTime() > now.getTime()) {
      dates.push(target);
    }

    cursor = new Date(year, month + 1, 1, 0, 0, 0, 0);
  }

  return dates;
}

const PERMISSION_ERROR = "Notification permission is off. Allow notifications for Tally in system settings and try again.";
export class NotificationPermissionRequiredError extends Error {
  constructor() {
    super(PERMISSION_ERROR);
  }
}

type ScheduleOptions = { openSettingsOnDeny?: boolean; promptIfNeeded?: boolean };

class NotificationService {
  private updates: Promise<unknown> = Promise.resolve();

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.updates.then(operation);
    this.updates = next.catch(() => {});
    return next;
  }

  private handledResponseKeys = new Set<string>();
  private initialization: Promise<void> | null = null;
  private readonly listeners = new Set<() => void>();
  private reminderReadiness: ReminderReadiness = { status: "checking", message: "Checking reminder readiness…" };
  private schedulingFailure: ReminderReadiness | null = null;
  private state = createSnapshot(this.reminderReadiness);

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = () => this.state;

  private emit() {
    this.listeners.forEach((listener) => listener());
  }

  private refreshStateFromStorage() {
    this.state = createSnapshot(this.reminderReadiness);
    this.emit();
  }

  private setReminderReadiness(readiness: ReminderReadiness) {
    if (this.reminderReadiness.status === readiness.status && this.reminderReadiness.message === readiness.message) return;
    this.reminderReadiness = readiness;
    this.refreshStateFromStorage();
  }

  private async checkReminderReadiness(permission: NotificationPermissionResult): Promise<ReminderReadiness> {
    let readiness: ReminderReadiness;
    if (Platform.OS === "web") {
      readiness = { status: "scheduler", message: "Scheduled reminders are available in the mobile app." };
    } else if (permission.status !== NotificationPermissionStatus.Granted) {
      readiness = { status: "permission", message: PERMISSION_ERROR };
    } else {
      try {
        readiness = await getReminderSchedulingReadiness();
      } catch {
        readiness = { status: "scheduler", message: "Tally couldn't verify the device's reminder scheduler." };
      }
    }
    if (readiness.status === "permission" || readiness.status === "channel" || readiness.status === "background") {
      this.schedulingFailure = null;
    }
    this.setReminderReadiness(canScheduleReminders(readiness) ? this.schedulingFailure ?? readiness : readiness);
    return readiness;
  }

  private recordSchedulingFailure() {
    this.schedulingFailure = { status: "scheduler", message: "The device couldn't schedule a reminder. Check Tally's notification and battery settings, then try again." };
    this.setReminderReadiness(this.schedulingFailure);
  }

  private async cancelExistingSchedule(
    preference: StoredNotificationPreference<unknown>,
  ) {
    if (!preference.schedule?.ids.length) {
      return;
    }

    await cancelScheduledNotificationIdsAsync(preference.schedule.ids);
  }

  private shouldRefreshMonthlyWindow() {
    const record = this.state.monthlyInsightPrompt.schedule;

    if (!record?.windowEndAt) {
      return true;
    }

    const windowEndAt = new Date(record.windowEndAt).getTime();
    const thirtyDaysFromNow = Date.now() + 1000 * 60 * 60 * 24 * 30;

    return windowEndAt <= thirtyDaysFromNow;
  }

  private async syncPermissionSnapshot(nativePermission?: NativePermissionSnapshot) {
    const permission =
      nativePermission ?? (await getPermissionsSnapshotAsync());
    const result = mapNativePermissionToResult(permission);

    notificationStorage.setPermissionSnapshot({
      canAskAgain: result.canAskAgain,
      hasRequestedBefore:
        this.state.permission.hasRequestedBefore ||
        result.status !== NotificationPermissionStatus.Undetermined,
      status: result.status,
    });
    this.refreshStateFromStorage();

    return result;
  }

  private async handleInitialNotificationResponse() {
    const response = await getLastNotificationResponseEnvelopeAsync();

    if (response) {
      await this.handleNotificationResponse(response);
    }
  }

  private async handleNotificationResponse(response: NotificationResponseEnvelope) {
    const dedupeKey = `${response.notificationId}:${response.actionIdentifier}`;

    if (this.handledResponseKeys.has(dedupeKey)) {
      return;
    }

    this.handledResponseKeys.add(dedupeKey);
    await handleNotificationResponse(response);
  }

  async ensurePermissionsAsync(options?: {
    openSettingsOnDeny?: boolean;
    promptIfNeeded?: boolean;
  }) {
    await configureNotificationChannelsAsync();
    await configureNotificationCategoriesAsync();

    const current = await getPermissionsSnapshotAsync();
    const shouldPrompt =
      options?.promptIfNeeded !== false &&
      (current.status === "undetermined" ||
        (current.status === NotificationPermissionStatus.Denied &&
          current.canAskAgain));

    if (shouldPrompt) {
      notificationStorage.setHasRequestedPermission(true);
      const requested = await requestPermissionsAsync();
      const result = await this.syncPermissionSnapshot(requested);

      if (
        result.status === NotificationPermissionStatus.Denied &&
        options?.openSettingsOnDeny
      ) {
        await Linking.openSettings();
      }

      return result;
    }

    const result = await this.syncPermissionSnapshot(current);

    if (
      result.status === NotificationPermissionStatus.Denied &&
      options?.openSettingsOnDeny
    ) {
      await Linking.openSettings();
    }

    return result;
  }

  initializeAsync(): Promise<void> {
    if (this.initialization) return this.initialization;
    this.initialization = (async () => {
      configureForegroundPresentation();
      await configureNotificationChannelsAsync();
      await configureNotificationCategoriesAsync();
      await this.refreshPermissionStatusAsync();
      await this.reconcileScheduledNotificationsAsync();
    })().catch(error => {
      console.warn("Notifications could not initialize", error);
    }).finally(() => { this.initialization = null; });
    return this.initialization;
  }

  async openSystemSettingsAsync(background = false) {
    if (this.reminderReadiness.status === "approximate" && Platform.OS === "android") {
      if (openExactAlarmSettings()) return;
      await Linking.openSettings();
      return;
    }
    if (!background && Platform.OS === "android" && Number(Platform.Version) >= 26 && applicationId) {
      try {
        await Linking.sendIntent("android.settings.APP_NOTIFICATION_SETTINGS", [
          { key: "android.provider.extra.APP_PACKAGE", value: applicationId },
        ]);
        return;
      } catch { /* Fall back to the app's general settings on customized Android builds. */ }
    }
    await Linking.openSettings();
  }

  reconcileScheduledNotificationsAsync() {
    return this.enqueue(() => this.reconcile());
  }

  private async reconcile() {
    const allowed = this.state.permission.status === NotificationPermissionStatus.Granted;
    const scheduledIds = new Set(await getAllScheduledNotificationIdsAsync());
    const timing = this.reminderReadiness.status;
    const upgrade = timing === "ready" && notificationStorage.getScheduleTiming() !== "ready";

    const daily = notificationStorage.getDailyFinanceReminder();
    const monthly = notificationStorage.getMonthlyInsightPrompt();

    if (
      (canScheduleReminders(this.reminderReadiness) || (this.schedulingFailure !== null && this.reminderReadiness.message === this.schedulingFailure.message))
      && daily.config.enabled &&
      (upgrade || !daily.schedule ||
        daily.schedule.ids.some((id) => !scheduledIds.has(id)))
    ) {
      await this.replaceDaily(daily.config, { promptIfNeeded: false, openSettingsOnDeny: false }).catch(error => console.warn("Daily reminders could not be reconciled", error));
    }

    if (
      allowed && monthly.config.enabled &&
      (upgrade || !monthly.schedule ||
        monthly.schedule.ids.some((id) => !scheduledIds.has(id)) ||
        this.shouldRefreshMonthlyWindow())
    ) {
      await this.replaceMonthly(monthly.config, { promptIfNeeded: false, openSettingsOnDeny: false }).catch(error => console.warn("Monthly insights could not be reconciled", error));
    }

    if (!daily.config.enabled && daily.schedule?.ids.length) {
      await this.replaceDaily(daily.config);
    }

    if (!monthly.config.enabled && monthly.schedule?.ids.length) {
      await this.replaceMonthly(monthly.config);
    }
    if (timing === "ready" || timing === "approximate") notificationStorage.setScheduleTiming(timing);
  }

  async refreshPermissionStatusAsync() {
    const permission = await this.syncPermissionSnapshot();
    await this.checkReminderReadiness(permission);
    return permission;
  }

  sendTestDailyFinanceReminderAsync() {
    return this.enqueue(async () => {
      const permission = await this.ensurePermissionsAsync({ openSettingsOnDeny: false, promptIfNeeded: false });
      const readiness = await this.checkReminderReadiness(permission);
      if (readiness.status === "permission") return null;
      if (!canScheduleReminders(this.reminderReadiness)) throw new Error(this.reminderReadiness.message);
      try {
        return await scheduleNotificationAsync(
          buildDailyReminderContent(notificationStorage.getDailyFinanceReminder().config),
          { channelId: NotificationChannelId.Reminders, kind: "seconds", seconds: 5 },
        );
      } catch (error) {
        this.recordSchedulingFailure();
        throw error;
      }
    });
  }

  scheduleDailyFinanceReminder(config: DailyFinanceReminderConfig, options?: ScheduleOptions) {
    return this.enqueue(() => this.replaceDaily({ ...config, enabled: true }, options));
  }

  private async replaceDaily(config: DailyFinanceReminderConfig, options?: ScheduleOptions) {
    const previous = notificationStorage.getDailyFinanceReminder();
    if (!config.enabled) {
      await this.cancelExistingSchedule(previous);
      const next = { config, schedule: null };
      notificationStorage.setDailyFinanceReminder(next);
      this.refreshStateFromStorage();
      return next;
    }
    config.reminders.forEach(({ hour, minute }) => {
      assertValidTime(hour, minute);
    });
    const weekdays = Array.from(
      new Set(
        config.weekdays.filter((weekday) => {
          return Number.isInteger(weekday) && weekday >= 1 && weekday <= 7;
        }),
      ),
    ).sort((a, b) => a - b);

    const permission = await this.ensurePermissionsAsync({
      openSettingsOnDeny: options?.openSettingsOnDeny ?? true,
      promptIfNeeded: options?.promptIfNeeded ?? true,
    });

    const readiness = await this.checkReminderReadiness(permission);
    if (readiness.status === "permission") {
      throw new NotificationPermissionRequiredError();
    }
    if (!canScheduleReminders(readiness)) throw new Error(readiness.message);

    const nextPreference: StoredNotificationPreference<DailyFinanceReminderConfig> =
      {
        config: {
          ...config,
          enabled: true,
        },
        schedule: null,
      };

    if (!weekdays.length || !config.reminders.length) throw new Error("Choose at least one reminder time and day.");
    const unique = new Map(config.reminders.map(time => [time.hour * 60 + time.minute, time]));
    const reminders = [...unique.values()].filter(time => !isTimeInQuietHours(time, config.quietHours));
    if (!reminders.length) throw new Error("All reminder times fall inside Quiet hours. Choose a time outside Quiet hours.");
    const content = buildDailyReminderContent(config);
    const ids: string[] = [];

    try {
      for (const reminder of reminders) {
        if (weekdays.length === 7) {
          ids.push(
            await scheduleNotificationAsync(content, {
              channelId: NotificationChannelId.Reminders,
              hour: reminder.hour,
              kind: "daily",
              minute: reminder.minute,
            }),
          );
        } else {
          for (const weekday of weekdays) {
            ids.push(
              await scheduleNotificationAsync(content, {
                channelId: NotificationChannelId.Reminders,
                hour: reminder.hour,
                kind: "weekly",
                minute: reminder.minute,
                weekday,
              }),
            );
          }
        }
      }
      await this.cancelExistingSchedule(previous);
    } catch (error) {
      await cancelScheduledNotificationIdsAsync(ids).catch(() => {});
      this.recordSchedulingFailure();
      throw error;
    }
    this.schedulingFailure = null;
    this.setReminderReadiness(readiness);
    nextPreference.schedule = buildScheduleRecord(ids);
    notificationStorage.setDailyFinanceReminder(nextPreference);
    this.refreshStateFromStorage();

    return nextPreference;
  }

  updateDailyFinanceReminder(patch: Partial<DailyFinanceReminderConfig>) {
    return this.enqueue(() => this.replaceDaily({
      ...notificationStorage.getDailyFinanceReminder().config, ...patch,
    }, { openSettingsOnDeny: false }));
  }

  async scheduleDailyReminder(
    time: ReminderTime,
    options?: {
      openSettingsOnDeny?: boolean;
      promptIfNeeded?: boolean;
    },
  ) {
    return this.scheduleDailyFinanceReminder({
      ...DEFAULT_DAILY_FINANCE_REMINDER,
      enabled: true,
      frequency: DailyFinanceReminderFrequency.Daily,
      reminders: [time],
    }, options);
  }

  setDailyReminderEnabled(enabled: boolean) {
    return this.updateDailyFinanceReminder({ enabled });
  }

  setDailyReminderTime(time: ReminderTime, index = 0) {
    return this.enqueue(() => {
      assertValidTime(time.hour, time.minute);
      const { config } = notificationStorage.getDailyFinanceReminder();
      return this.replaceDaily({
        ...config,
        reminders: withUpdatedReminderTime(config.reminders, index, time),
      }, { openSettingsOnDeny: false });
    });
  }

  addDailyReminderTime(time?: ReminderTime) {
    return this.enqueue(() => {
      const { config } = notificationStorage.getDailyFinanceReminder();
      if (config.reminders.length >= 5) throw Error("You can set up to five reminder times.");
      const last = config.reminders[config.reminders.length - 1] ?? DEFAULT_DAILY_FINANCE_REMINDER.reminders[0];
      const next = time ?? { hour: (last.hour + 1) % 24, minute: last.minute };
      assertValidTime(next.hour, next.minute);
      return this.replaceDaily({ ...config, reminders: [...config.reminders, next] },
        { openSettingsOnDeny: false });
    });
  }

  removeDailyReminderTime(index: number) {
    return this.enqueue(() => {
      const { config } = notificationStorage.getDailyFinanceReminder();
      const reminders = withoutReminderTime(config.reminders, index);
      if (reminders === config.reminders) throw Error("Keep at least one reminder time.");
      return this.replaceDaily({ ...config, reminders }, { openSettingsOnDeny: false });
    });
  }

  cancelDailyFinanceReminder() {
    return this.updateDailyFinanceReminder({ enabled: false });
  }

  scheduleMonthlyInsightPrompt(config: MonthlyInsightPromptConfig, options?: ScheduleOptions) {
    return this.enqueue(() => this.replaceMonthly({ ...config, enabled: true }, options));
  }

  private async replaceMonthly(config: MonthlyInsightPromptConfig, options?: ScheduleOptions) {
    const previous = notificationStorage.getMonthlyInsightPrompt();
    if (!config.enabled) {
      await this.cancelExistingSchedule(previous);
      const next = { config, schedule: null };
      notificationStorage.setMonthlyInsightPrompt(next);
      this.refreshStateFromStorage();
      return next;
    }
    assertValidTime(config.hour, config.minute);

    const permission = await this.ensurePermissionsAsync({
      openSettingsOnDeny: options?.openSettingsOnDeny ?? true,
      promptIfNeeded: options?.promptIfNeeded ?? true,
    });

    if (permission.status !== NotificationPermissionStatus.Granted) {
      throw Error(PERMISSION_ERROR);
    }

    const quietHours = this.state.dailyFinanceReminder.config.quietHours;
    const dates = buildUpcomingMonthlyDates(config).map((date) =>
      moveDateOutOfQuietHours(date, quietHours),
    );
    const ids: string[] = [];

    try {
      for (const date of dates) {
        ids.push(
          await scheduleNotificationAsync(buildMonthlyInsightContent(date, config.timing), {
            channelId: NotificationChannelId.Insights,
            date: date.toISOString(),
            kind: "date",
          }),
        );
      }
      await this.cancelExistingSchedule(previous);
    } catch (error) {
      await cancelScheduledNotificationIdsAsync(ids).catch(() => {});
      throw error;
    }
    const nextPreference: StoredNotificationPreference<MonthlyInsightPromptConfig> =
      {
        config: {
          ...config,
          enabled: true,
        },
        schedule: buildScheduleRecord(
          ids,
          dates[dates.length - 1]?.toISOString(),
        ),
      };

    notificationStorage.setMonthlyInsightPrompt(nextPreference);
    this.refreshStateFromStorage();

    return nextPreference;
  }

  updateMonthlyInsightPrompt(patch: Partial<MonthlyInsightPromptConfig>) {
    return this.enqueue(() => this.replaceMonthly({
      ...notificationStorage.getMonthlyInsightPrompt().config, ...patch,
    }, { openSettingsOnDeny: false }));
  }

  cancelMonthlyInsightPrompt() {
    return this.updateMonthlyInsightPrompt({ enabled: false });
  }

  restoreReminders(daily: DailyFinanceReminderConfig, monthly: MonthlyInsightPromptConfig) {
    return this.enqueue(async () => {
      const options = { promptIfNeeded: false, openSettingsOnDeny: false };
      const failures: string[] = [];
      const collect = async (label: string, replace: () => Promise<unknown>) => {
        try {
          await replace();
        } catch (error) {
          failures.push(label + ": " + (error instanceof Error ? error.message : "Could not schedule. Try again in Settings."));
        }
      };
      await collect("Daily reminders", () => this.replaceDaily(daily, options));
      await collect("Monthly insights", () => this.replaceMonthly(monthly, options));
      return failures;
    });
  }

  attachListeners() {
    let isDisposed = false;

    void this.handleInitialNotificationResponse().catch(error => { console.warn("Notification response failed", error); });

    const removeReceiptListener = subscribeToNotificationReceipts(() => {
      if (!isDisposed) {
        this.refreshStateFromStorage();
      }
    });

    const removeResponseListener = subscribeToNotificationResponses(
      (response) => {
        if (!isDisposed) {
          void this.handleNotificationResponse(response).catch(error => { console.warn("Notification response failed", error); });
        }
      },
    );

    return () => {
      isDisposed = true;
      removeReceiptListener();
      removeResponseListener();
    };
  }
}

export const notificationService = new NotificationService();
