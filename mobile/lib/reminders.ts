import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

/**
 * Local reminders only (scheduled on the device; no push token, nothing sent to a server):
 *   - one daily nudge at 19:00 to keep the streak
 *   - one at 09:00 on the due date a student sets on a task
 * Off until the student turns them on in My path.
 */
const FLAG = 'reminders:on';
const DAILY_ID = 'daily-goal';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export const remindersOn = async () => (await AsyncStorage.getItem(FLAG).catch(() => null)) === '1';

/** Ask permission and schedule the daily nudge. False if the student declined. */
export async function enableReminders(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
  }
  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_ID,
    content: { title: 'Keep your streak going', body: 'One small task today moves your plan forward.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 19, minute: 0 },
  });
  await AsyncStorage.setItem(FLAG, '1');
  return true;
}

export async function disableReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(FLAG);
}

/** Set, move or clear (due undefined / past / malformed) the reminder for one task. No-op while reminders are off. */
export async function remindDue(key: string, title: string, due: string | undefined): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(`due:${key}`);
    if (!due || !/^\d{4}-\d{2}-\d{2}$/.test(due) || !(await remindersOn())) return;
    const [y, m, d] = due.split('-').map(Number);
    const at = new Date(y, m - 1, d, 9, 0);
    if (Number.isNaN(at.getTime()) || at.getTime() <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: `due:${key}`,
      content: { title: 'Due today', body: title },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
  } catch { /* a reminder that fails to schedule must never break ticking a task */ }
}
