import type { AppState } from "@/types";
import { getTodayKey, isHabitScheduledOnDate } from "./schedule";

export function isInQuietHours(state: AppState, now = new Date()): boolean {
  const n = state.preferences.notifications;
  if (!n.quietHoursEnabled) return false;
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = (n.quietHoursStart || "22:30").split(":").map(Number);
  const [eh, em] = (n.quietHoursEnd || "07:00").split(":").map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (startMins <= endMins) {
    return currentMins >= startMins && currentMins <= endMins;
  }
  // Spans midnight (e.g., 22:30 -> 07:00)
  return currentMins >= startMins || currentMins <= endMins;
}

export interface UpcomingReminderItem {
  id: string;
  time: string;
  title: string;
  subtitle: string;
  type: "habit" | "summary" | "goal" | "custom";
}

export function getTodaysReminders(state: AppState): UpcomingReminderItem[] {
  const todayKey = getTodayKey(state.user.timezone);
  const dow = new Date().getDay();
  const items: UpcomingReminderItem[] = [];

  for (const habit of state.habits) {
    if (habit.status !== "active") continue;
    if (!isHabitScheduledOnDate(habit, todayKey)) continue;
    for (const r of habit.reminders || []) {
      if (!r.enabled) continue;
      if (r.weekdays.length > 0 && !r.weekdays.includes(dow)) continue;
      const done = state.habitEntries[todayKey]?.[habit.id]?.status === "completed";
      if (done) continue;
      items.push({
        id: r.id,
        time: r.time,
        title: habit.name,
        subtitle: r.label || "Habit reminder",
        type: "habit",
      });
    }
  }

  const notifCfg = state.preferences.notifications;
  if (notifCfg.dailySummary) {
    items.push({
      id: "daily-summary",
      time: notifCfg.dailySummaryTime,
      title: "Daily Progress Summary",
      subtitle: "Review today's habits & journal",
      type: "summary",
    });
  }
  if (notifCfg.weeklySummary && dow === (state.user.firstDayOfWeek === 1 ? 0 : 6)) {
    items.push({
      id: "weekly-summary",
      time: notifCfg.weeklySummaryTime,
      title: "Weekly Reflection Summary",
      subtitle: "Review weekly consistency & goals",
      type: "summary",
    });
  }

  if (notifCfg.goalDeadlines) {
    for (const goal of state.goals) {
      if (goal.status !== "active" || !goal.deadline) continue;
      const daysLeft = Math.round(
        (new Date(goal.deadline).getTime() - new Date(todayKey).getTime()) / 86400000
      );
      if (daysLeft >= 0 && daysLeft <= 7) {
        items.push({
          id: `goal-due-${goal.id}`,
          time: "09:00",
          title: goal.name,
          subtitle: daysLeft === 0 ? "Goal due today" : `Goal due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
          type: "goal",
        });
      }
    }
  }

  return items.sort((a, b) => a.time.localeCompare(b.time));
}

export function canUseBrowserNotifications(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!canUseBrowserNotifications()) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function sendBrowserNotification(title: string, body: string): void {
  if (!canUseBrowserNotifications()) return;
  if (Notification.permission !== "granted") return;
  try {
    new Notification(title, { body });
  } catch {
    // Ignore in restricted environments
  }
}
