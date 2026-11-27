const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../scripts/test-support/load-ts.cjs');

function notifications({
  permission = 'granted', blocked = false, failAt = 0, version = 36,
  applicationId = 'com.stephenpaul.tally', backgroundRestricted = false, exactAlarmsAllowed = true,
} = {}) {
  const calls = [];
  const scheduled = new Map();
  const store = new Map();
  let receipt;
  let scheduleCount = 0;
  let handler;
  const native = {
    AndroidImportance: { NONE: 0, DEFAULT: 3 },
    SchedulableTriggerInputTypes: { DAILY: 'daily', WEEKLY: 'weekly', DATE: 'date', TIME_INTERVAL: 'timeInterval' },
    getPermissionsAsync: async () => ({ status: permission, granted: permission === 'granted', canAskAgain: false }),
    requestPermissionsAsync: async () => { calls.push('permission prompt'); return { status: permission, granted: permission === 'granted', canAskAgain: false }; },
    setNotificationChannelAsync: async () => {},
    getNotificationChannelAsync: async () => ({ importance: blocked ? 0 : 3 }),
    getNextTriggerDateAsync: async () => Date.now() + 60_000,
    getAllScheduledNotificationsAsync: async () => Array.from(scheduled, ([identifier]) => ({ identifier })),
    getLastNotificationResponseAsync: async () => null,
    setNotificationHandler: value => { handler = value; },
    scheduleNotificationAsync: async request => {
      calls.push(request); scheduleCount++;
      if (scheduleCount === failAt) throw new Error('Native scheduler failed');
      const id = 'notification-' + scheduleCount;
      if (request.trigger?.type) scheduled.set(id, request); else receipt?.({ request: { identifier: id, content: request.content } });
      return id;
    },
    cancelScheduledNotificationAsync: async id => { calls.push({ canceled: id }); scheduled.delete(id); },
    addNotificationReceivedListener: callback => { receipt = callback; return { remove() { receipt = null; } }; },
    addNotificationResponseReceivedListener: () => ({ remove() {} }),
  };
  const load = loader({
    expo: { requireOptionalNativeModule: () => ({
      getStatus: () => ({ backgroundRestricted, exactAlarmsAllowed, alarmServiceAvailable: true }),
    }) },
    'expo-application': { applicationId },
    'expo-notifications': native,
    'react-native': { Platform: { OS: 'android', Version: version }, Linking: {
      openSettings: async () => { calls.push('settings opened'); },
      sendIntent: async (action, extras) => { calls.push({ action, extras }); },
    } },
    'react-native-mmkv': { createMMKV: () => ({ getBoolean: key => store.get(key), getString: key => store.get(key), set: (key, value) => store.set(key, value), remove: key => store.delete(key) }) },
    './notification.handlers': { handleNotificationResponse: async () => {} },
  });
  const { notificationService: service, NotificationPermissionRequiredError } = load('src/services/notifications/notification.service.ts');
  const { notificationStorage: storage } = load('src/services/notifications/notification.storage.ts');
  const types = load('src/services/notifications/notification.types.ts');
  return { service, storage, types, calls, scheduled, NotificationPermissionRequiredError, handler: () => handler };
}
test('Android test notifications use a scheduled alarm on the same channel as reminders', async () => {
  const { service, calls, handler, types } = notifications();
  const detach = service.attachListeners();
  try {
    assert.equal(await service.sendTestDailyFinanceReminderAsync(), 'notification-1');
    const request = calls.find(call => call.content);
    assert.deepEqual(request.trigger, { channelId: types.NotificationChannelId.Reminders, type: 'timeInterval', repeats: false, seconds: 5 });
    assert.equal((await handler().handleNotification()).shouldShowBanner, true);
  } finally { detach(); }
});
test('a blocked Android notification channel produces an actionable failure, never a false sent message', async () => {
  const { service, calls } = notifications({ blocked: true });
  await assert.rejects(service.sendTestDailyFinanceReminderAsync(), /channel is blocked.*Android settings/);
  await assert.rejects(service.setDailyReminderEnabled(true), /channel is blocked.*Android settings/);
  assert.equal(service.getSnapshot().reminderReadiness.status, 'channel');
  assert.equal(calls.some(call => call.content), false);
});
test('Android background restriction blocks both the alarm test and recurring reminders', async () => {
  const { service, scheduled } = notifications({ backgroundRestricted: true });
  await service.initializeAsync();
  assert.equal(service.getSnapshot().reminderReadiness.status, 'background');
  await assert.rejects(service.sendTestDailyFinanceReminderAsync(), /restricting Tally in the background/);
  await assert.rejects(service.setDailyReminderEnabled(true), /restricting Tally in the background/);
  assert.equal(scheduled.size, 0);
});
test('Android inexact alarms remain usable with an approximate timing status', async () => {
  const { service, scheduled } = notifications({ exactAlarmsAllowed: false });
  await service.initializeAsync();
  assert.equal(service.getSnapshot().reminderReadiness.status, 'approximate');
  await service.setDailyReminderEnabled(true);
  await service.sendTestDailyFinanceReminderAsync();
  assert.deepEqual([...scheduled.values()].map(request => request.trigger.type), ['daily', 'timeInterval']);
});
test('a denied reminder action exposes the permission failure and opens notification settings only on request', async () => {
  const { service, calls, NotificationPermissionRequiredError } = notifications({
    permission: 'denied', applicationId: 'com.stephenpaul.tally.releasecheck',
  });
  await assert.rejects(service.setDailyReminderEnabled(true), NotificationPermissionRequiredError);
  assert.equal(await service.sendTestDailyFinanceReminderAsync(), null);
  assert.deepEqual(calls, []);
  await service.openSystemSettingsAsync();
  assert.deepEqual(calls, [{
    action: 'android.settings.APP_NOTIFICATION_SETTINGS',
    extras: [{ key: 'android.provider.extra.APP_PACKAGE', value: 'com.stephenpaul.tally.releasecheck' }],
  }]);
});
test('background reconciliation never opens settings or prompts for permission', async () => {
  const { service, storage, types, calls } = notifications({ permission: 'denied' });
  storage.setDailyFinanceReminder({ config: { ...types.DEFAULT_DAILY_FINANCE_REMINDER, enabled: true }, schedule: null });
  storage.setMonthlyInsightPrompt({ config: { ...types.DEFAULT_MONTHLY_INSIGHT_PROMPT, enabled: true }, schedule: null });
  await service.initializeAsync();
  assert.equal(calls.includes('settings opened'), false);
  assert.equal(calls.includes('permission prompt'), false);
  assert.equal(calls.some(call => call.content), false);
});
test('a failed reminder update removes partial new schedules and preserves the previous working schedule', async () => {
  const { service, storage, types, scheduled, calls } = notifications({ failAt: 2 });
  const config = { ...types.DEFAULT_DAILY_FINANCE_REMINDER, enabled: true };
  storage.setDailyFinanceReminder({ config, schedule: { ids: ['old'], scheduledAt: '' } });
  scheduled.set('old', {});
  await assert.rejects(service.scheduleDailyFinanceReminder({ ...config, reminders: [{ hour: 10, minute: 0 }, { hour: 11, minute: 0 }] }), /Native scheduler failed/);
  assert.deepEqual(Array.from(scheduled.keys()), ['old']);
  assert.deepEqual(storage.getDailyFinanceReminder().schedule.ids, ['old']);
  assert.equal(service.getSnapshot().reminderReadiness.status, 'scheduler');
  await assert.rejects(service.sendTestDailyFinanceReminderAsync(), /couldn't schedule a reminder/);
  assert.equal(calls.some(call => call.canceled === 'old'), false);
});
test('quiet hours cannot silently enable reminders with no scheduled notifications', async () => {
  const { service, types, calls } = notifications();
  await assert.rejects(service.scheduleDailyFinanceReminder({ ...types.DEFAULT_DAILY_FINANCE_REMINDER, quietHours: { enabled: true, startHour: 20, startMinute: 0, endHour: 8, endMinute: 0 } }), /All reminder times fall inside Quiet hours/);
  assert.equal(calls.some(call => call.content), false);
});

test('Android versions before notification channels can still deliver a test notification', async () => {
  const { service, calls } = notifications({ version: 25, blocked: true });
  assert.equal(await service.sendTestDailyFinanceReminderAsync(), 'notification-1');
  assert.equal(calls.some(call => call.content), true);
});

test("backup validation accepts native daily and weekend weekdays and restore replaces IDs", async () => {
  const { service, storage, types, scheduled } = notifications();
  const { validateBackup } = loader()("modules/Backup/model.ts");
  const daily = { ...types.DEFAULT_DAILY_FINANCE_REMINDER, enabled: true };
  const monthly = { ...types.DEFAULT_MONTHLY_INSIGHT_PROMPT, enabled: true };
  const validate = (daily, monthly) => validateBackup({
    format: "tally-backup", version: 1, sections: ["preferences"], preferences: {},
    database: {}, reminders: { daily, monthly },
  }).reminders;
  const initial = validate(daily, monthly);
  assert.deepEqual(await service.restoreReminders(initial.daily, initial.monthly), []);
  assert.ok([...scheduled.values()].some(request => request.trigger.type === "daily" && request.trigger.hour === 21));
  const prior = [...scheduled.keys()];
  const restored = validate({ ...daily, frequency: "weekends", weekdays: [1, 7], reminders: [{ hour: 14, minute: 30 }] },
    { ...monthly, hour: 7 });
  assert.deepEqual(await service.restoreReminders(restored.daily, restored.monthly), []);
  assert.ok(prior.every(id => !scheduled.has(id)));
  assert.deepEqual([...scheduled.values()].filter(request => request.trigger.type === "weekly")
    .map(request => [request.trigger.weekday, request.trigger.hour, request.trigger.minute]), [[1, 14, 30], [7, 14, 30]]);
  assert.equal(storage.getMonthlyInsightPrompt().config.hour, 7);
  assert.throws(() => validate({ ...daily, weekdays: [0, 6] }, monthly), /Invalid reminder/);
});

test("denied restore preserves working configuration and concurrent edits combine on the latest settings", async () => {
  const denied = notifications({ permission: "denied" });
  const previous = { ...denied.types.DEFAULT_DAILY_FINANCE_REMINDER, enabled: true };
  denied.storage.setDailyFinanceReminder({ config: previous, schedule: { ids: ["old"], scheduledAt: "" } });
  denied.scheduled.set("old", {});
  await assert.rejects(denied.service.setDailyReminderTime({ hour: 12, minute: 0 }), /permission is off/);
  const warnings = await denied.service.restoreReminders({ ...previous, weekdays: [1, 7] }, denied.types.DEFAULT_MONTHLY_INSIGHT_PROMPT);
  assert.match(warnings[0], /Daily reminders.*permission is off/);
  assert.deepEqual(denied.storage.getDailyFinanceReminder().config, previous);
  assert.deepEqual([...denied.scheduled.keys()], ["old"]);

  const { service, storage, types, scheduled } = notifications();
  await service.setDailyReminderEnabled(true);
  await Promise.all([
    service.updateDailyFinanceReminder({ weekdays: [1, 7], frequency: "weekends" }),
    service.setDailyReminderTime({ hour: 15, minute: 30 }),
    service.updateDailyFinanceReminder({ tone: "direct" }),
  ]);
  const final = storage.getDailyFinanceReminder();
  assert.deepEqual(final.config.weekdays, [1, 7]);
  assert.equal(final.config.tone, "direct");
  assert.deepEqual(final.config.reminders, [{ hour: 15, minute: 30 }]);
  assert.deepEqual([...scheduled.keys()], final.schedule.ids);
  assert.equal(scheduled.size, 2);
  await service.restoreReminders({ ...types.DEFAULT_DAILY_FINANCE_REMINDER, weekdays: [1, 7] }, types.DEFAULT_MONTHLY_INSIGHT_PROMPT);
  assert.deepEqual(storage.getDailyFinanceReminder().config.weekdays, [1, 7]);
  assert.equal(scheduled.size, 0);
});
