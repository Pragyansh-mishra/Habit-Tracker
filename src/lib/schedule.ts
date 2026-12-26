import type { Habit, HabitEntry } from "@/types";

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTodayKey(timezone?: string): string {
  if (timezone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(new Date());
      const y = parts.find((p) => p.type === "year")?.value;
      const m = parts.find((p) => p.type === "month")?.value;
      const d = parts.find((p) => p.type === "day")?.value;
      if (y && m && d) return `${y}-${m}-${d}`;
    } catch {
      // Fallback to local clock
    }
  }
  return formatDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return formatDateKey(d);
}

export function diffDays(a: string, b: string): number {
  const da = parseDateKey(a);
  const db = parseDateKey(b);
  const utcA = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const utcB = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((utcA - utcB) / 86400000);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getDateRange(startKey: string, endKey: string): string[] {
  if (startKey > endKey) return [];
  const result: string[] = [];
  let cursor = startKey;
  let guard = 0;
  while (cursor <= endKey && guard < 2000) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
    guard++;
  }
  return result;
}

export function getWeekBounds(dateKey: string, firstDayOfWeek: 0 | 1 = 1): { start: string; end: string } {
  const d = parseDateKey(dateKey);
  const dow = d.getDay();
  const offset = (dow - firstDayOfWeek + 7) % 7;
  const start = addDays(dateKey, -offset);
  const end = addDays(start, 6);
  return { start, end };
}

export function getMonthBounds(year: number, month: number): { start: string; end: string } {
  const start = formatDateKey(new Date(year, month, 1));
  const end = formatDateKey(new Date(year, month + 1, 0));
  return { start, end };
}

export function getWeekKey(dateKey: string, firstDayOfWeek: 0 | 1 = 1): string {
  return getWeekBounds(dateKey, firstDayOfWeek).start;
}

export function formatReadableDate(dateKey: string, options?: Intl.DateTimeFormatOptions): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString(
    undefined,
    options || { weekday: "short", month: "short", day: "numeric", year: "numeric" }
  );
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTargetLabel(habit: Habit): string {
  switch (habit.trackingType) {
    case "boolean":
      return "Done / Not done";
    case "avoidance":
      return "Avoid";
    case "duration":
      return formatDuration(habit.target || 0);
    case "rating":
      return `${habit.target || 1}/${habit.ratingMax || 5} rating`;
    case "quantity":
      return `${habit.target || 1} ${habit.unit || "units"}`.trim();
    case "numerical":
      return `${habit.target || 1}${habit.unit ? ` ${habit.unit}` : ""}`;
    default:
      return `${habit.target || 1}`;
  }
}

export function formatEntryValue(habit: Habit, entry?: HabitEntry): string {
  if (!entry) return "Pending";
  if (entry.status === "skipped") return "Skipped";
  if (entry.status === "missed") return "Missed";
  switch (habit.trackingType) {
    case "boolean":
      return "Completed";
    case "avoidance":
      return "Avoided";
    case "duration":
      return formatDuration(entry.value || 0);
    case "rating":
      return `${entry.value}/${habit.ratingMax || 5}`;
    case "quantity":
    case "numerical":
      return `${entry.value}${habit.unit ? ` ${habit.unit}` : ""}`;
    default:
      return String(entry.value);
  }
}

export function isHabitPausedOnDate(habit: Habit, dateKey: string): boolean {
  if (!habit.pausedRanges || habit.pausedRanges.length === 0) return false;
  return habit.pausedRanges.some((r) => dateKey >= r.startDate && dateKey <= r.endDate);
}

export function isRestDay(habit: Habit, dateKey: string): boolean {
  const restDays = habit.schedule?.restDays;
  if (!restDays || restDays.length === 0) return false;
  const dow = parseDateKey(dateKey).getDay();
  return restDays.includes(dow);
}

/**
 * Determines whether a habit is scheduled on a given dateKey.
 * Rest days, pause ranges, archived dates, before startDate, and after endDate return false.
 */
export function isHabitScheduledOnDate(habit: Habit, dateKey: string, includeArchived = false): boolean {
  if (habit.status === "archived" && !includeArchived) return false;
  if (habit.status === "archived" && habit.archivedAt) {
    const archivedKey = habit.archivedAt.slice(0, 10);
    if (dateKey > archivedKey) return false;
  }
  if (habit.startDate && dateKey < habit.startDate) return false;
  if (habit.endDate && dateKey > habit.endDate) return false;
  if (isHabitPausedOnDate(habit, dateKey)) return false;
  if (isRestDay(habit, dateKey)) return false;

  const schedule = habit.schedule || { type: "daily" };
  const date = parseDateKey(dateKey);
  const dow = date.getDay();
  const dom = date.getDate();

  switch (schedule.type) {
    case "daily":
      return true;
    case "weekdays":
      return Array.isArray(schedule.weekdays) && schedule.weekdays.length > 0
        ? schedule.weekdays.includes(dow)
        : true;
    case "days_per_week":
      // Flexible N days/week: scheduled daily unless marked rest day; completion goals track weekly target
      return true;
    case "monthly_dates":
      return Array.isArray(schedule.monthlyDates) && schedule.monthlyDates.length > 0
        ? schedule.monthlyDates.includes(dom)
        : false;
    case "interval": {
      const interval = Math.max(1, schedule.intervalDays || 1);
      const anchor = habit.startDate || dateKey;
      const d = diffDays(dateKey, anchor);
      return d >= 0 && d % interval === 0;
    }
    default:
      return true;
  }
}

export function getEntryCompletionFraction(habit: Habit, entry?: HabitEntry): number {
  if (!entry || entry.status === "missed") return 0;
  if (entry.status === "skipped") return 0;
  if (habit.trackingType === "boolean" || habit.trackingType === "avoidance") {
    return entry.status === "completed" ? 1 : 0;
  }
  const target = Math.max(1, habit.target || 1);
  const raw = (entry.value || 0) / target;
  if (habit.allowExceedTarget) {
    return Math.max(0, raw);
  }
  return Math.max(0, Math.min(1, raw));
}

export function isEntryCompleted(entry?: HabitEntry): boolean {
  return !!entry && entry.status === "completed";
}

export function describeSchedule(habit: Habit): string {
  const s = habit.schedule;
  const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  switch (s.type) {
    case "daily":
      return "Every day";
    case "weekdays":
      if (!s.weekdays || s.weekdays.length === 0) return "Every day";
      return s.weekdays.map((d) => dayLabels[d]).join(", ");
    case "days_per_week":
      return `${s.daysPerWeek || 3}× / week`;
    case "monthly_dates":
      if (!s.monthlyDates || s.monthlyDates.length === 0) return "Monthly";
      return `Dates: ${s.monthlyDates.slice().sort((a, b) => a - b).join(", ")}`;
    case "interval":
      return `Every ${s.intervalDays || 2} days`;
    default:
      return "Every day";
  }
}
