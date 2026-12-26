import type { AppState, Category, Goal, Habit, HabitEntry } from "@/types";
import {
  addDays,
  getDateRange,
  getDaysInMonth,
  getMonthBounds,
  getTodayKey,
  getWeekBounds,
  isHabitScheduledOnDate,
  parseDateKey,
} from "./schedule";

export interface DaySummary {
  dateKey: string;
  scheduled: number;
  completed: number;
  skipped: number;
  missed: number;
  pending: number;
  denominator: number; // scheduled - skipped
  percentage: number;
}

export interface HabitAnalytics {
  habit: Habit;
  scheduledDays: number;
  completedDays: number;
  missedDays: number;
  skippedDays: number;
  denominator: number;
  percentage: number;
  currentStreak: number;
  longestStreak: number;
  averageDailyProgress: number; // average entry value over completed entries (or % for boolean)
  totalValue: number;
  averageValue: number;
  highestValue: number;
  lowestValue: number;
  targetAchievementRate: number;
  bestMonth: { label: string; percentage: number } | null;
  weeklyConsistency: { label: string; percentage: number }[];
  monthlyConsistency: { label: string; percentage: number }[];
}

export interface CategoryAnalytics {
  category: Category;
  totalHabits: number;
  scheduled: number;
  completed: number;
  skipped: number;
  percentage: number;
  totalDurationMinutes: number;
  bestHabit: { name: string; percentage: number } | null;
  lowestHabit: { name: string; percentage: number } | null;
}

export interface HabitCorrelation {
  habitA: string;
  habitB: string;
  coefficient: number; // Pearson r in [-1, 1]
  sampleSize: number;
}

export interface BehaviouralInsights {
  weekdayStats: { day: string; short: string; percentage: number; scheduled: number; completed: number }[];
  mostProductiveWeekday: { day: string; percentage: number } | null;
  leastConsistentWeekday: { day: string; percentage: number } | null;
  bestWeek: { start: string; end: string; percentage: number } | null;
  bestMonth: { label: string; percentage: number } | null;
  frequentlyMissed: { habitId: string; name: string; missed: number; percentage: number }[];
  improvingHabits: { habitId: string; name: string; delta: number }[];
  decliningHabits: { habitId: string; name: string; delta: number }[];
  monthOverMonthDelta: number | null;
  correlations: HabitCorrelation[];
}

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function safePercent(num: number, den: number): number {
  if (!den || den <= 0) return 0;
  return Math.round((num / den) * 100);
}

export function getDaySummary(
  state: AppState,
  dateKey: string,
  options?: { habitIds?: string[]; categoryId?: string; includeArchived?: boolean }
): DaySummary {
  const todayKey = getTodayKey(state.user.timezone);
  const dayEntries = state.habitEntries[dateKey] || {};
  const habits = state.habits.filter((h) => {
    if (options?.habitIds && !options.habitIds.includes(h.id)) return false;
    if (options?.categoryId && h.categoryId !== options.categoryId) return false;
    return isHabitScheduledOnDate(h, dateKey, options?.includeArchived ?? true);
  });

  let completed = 0;
  let skipped = 0;
  let missed = 0;
  let pending = 0;

  for (const h of habits) {
    const entry = dayEntries[h.id];
    if (entry?.status === "completed") completed++;
    else if (entry?.status === "skipped") skipped++;
    else if (entry?.status === "missed") missed++;
    else if (dateKey < todayKey) missed++;
    else pending++;
  }

  const denominator = Math.max(0, habits.length - skipped);
  return {
    dateKey,
    scheduled: habits.length,
    completed,
    skipped,
    missed,
    pending,
    denominator,
    percentage: safePercent(completed, denominator),
  };
}

/**
 * Calculates accurate current & longest streak for a habit across month/year boundaries.
 * Rest days, unscheduled days, paused days, and skipped days NEVER break streaks.
 */
export function calculateHabitStreaks(
  habit: Habit,
  habitEntries: Record<string, Record<string, HabitEntry>>,
  referenceDateKey: string
): { currentStreak: number; longestStreak: number } {
  const start = habit.startDate || referenceDateKey;
  if (start > referenceDateKey) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Forward scan for longest streak across all time up to referenceDateKey
  let longest = 0;
  let running = 0;
  const maxDaysBack = Math.min(1100, Math.max(0, Math.round((parseDateKey(referenceDateKey).getTime() - parseDateKey(start).getTime()) / 86400000)));
  const scanStart = maxDaysBack >= 1100 ? addDays(referenceDateKey, -1100) : start;

  let cursor = scanStart;
  while (cursor <= referenceDateKey) {
    if (isHabitScheduledOnDate(habit, cursor, true)) {
      const entry = habitEntries[cursor]?.[habit.id];
      if (entry?.status === "completed") {
        running++;
        if (running > longest) longest = running;
      } else if (entry?.status === "skipped") {
        // Skipped does not break streak
      } else if (cursor < referenceDateKey) {
        running = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }

  // Backward scan from referenceDateKey for current streak (grace on today if not yet logged)
  let current = 0;
  let backCursor = referenceDateKey;
  let guard = 0;
  while (backCursor >= start && guard < 1100) {
    if (isHabitScheduledOnDate(habit, backCursor, true)) {
      const entry = habitEntries[backCursor]?.[habit.id];
      if (entry?.status === "completed") {
        current++;
      } else if (entry?.status === "skipped") {
        // Neutral, keep scanning
      } else if (backCursor === referenceDateKey) {
        // Today still pending doesn't break yesterday's streak
      } else {
        break;
      }
    }
    backCursor = addDays(backCursor, -1);
    guard++;
  }

  return { currentStreak: current, longestStreak: longest };
}

/**
 * Overall user streak: consecutive scheduled days up to today where at least one habit was completed
 * (or 100% of scheduled habits if requireAll is true).
 */
export function calculateGlobalStreak(state: AppState, todayKey: string, requireAll = false): { current: number; longest: number } {
  const activeHabits = state.habits.filter((h) => h.status !== "archived");
  if (activeHabits.length === 0) return { current: 0, longest: 0 };

  const earliest = activeHabits
    .map((h) => h.startDate)
    .filter(Boolean)
    .sort()[0] || todayKey;

  const entryDates = Object.keys(state.habitEntries).sort();
  const scanStart = entryDates[0] && entryDates[0] < earliest ? entryDates[0] : earliest;
  const clampedStart = scanStart < addDays(todayKey, -730) ? addDays(todayKey, -730) : scanStart;

  let longest = 0;
  let running = 0;
  const dates = getDateRange(clampedStart, todayKey);
  for (const dk of dates) {
    const sum = getDaySummary(state, dk, { includeArchived: false });
    if (sum.scheduled === 0) continue; // rest day / nothing scheduled
    if (sum.denominator === 0) continue; // all skipped
    const success = requireAll ? sum.completed === sum.denominator : sum.completed > 0;
    if (success) {
      running++;
      if (running > longest) longest = running;
    } else if (dk < todayKey) {
      running = 0;
    }
  }

  let current = 0;
  let back = todayKey;
  let guard = 0;
  while (back >= clampedStart && guard < 730) {
    const sum = getDaySummary(state, back, { includeArchived: false });
    if (sum.scheduled > 0 && sum.denominator > 0) {
      const success = requireAll ? sum.completed === sum.denominator : sum.completed > 0;
      if (success) {
        current++;
      } else if (back === todayKey) {
        // grace period for today
      } else {
        break;
      }
    }
    back = addDays(back, -1);
    guard++;
  }

  return { current, longest };
}

export function getRangeStats(
  state: AppState,
  startKey: string,
  endKey: string,
  options?: { habitIds?: string[]; categoryId?: string }
) {
  const todayKey = getTodayKey(state.user.timezone);
  const effectiveEnd = endKey > todayKey ? todayKey : endKey;
  const dates = getDateRange(startKey, effectiveEnd);

  let scheduled = 0;
  let completed = 0;
  let skipped = 0;
  let missed = 0;
  let activeDays = 0;
  const dailySeries: { dateKey: string; label: string; percentage: number; completed: number; scheduled: number }[] = [];

  for (const dk of dates) {
    const s = getDaySummary(state, dk, { ...options, includeArchived: true });
    scheduled += s.scheduled;
    completed += s.completed;
    skipped += s.skipped;
    missed += s.missed;
    if (s.completed > 0) activeDays++;
    const d = parseDateKey(dk);
    dailySeries.push({
      dateKey: dk,
      label: `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`,
      percentage: s.percentage,
      completed: s.completed,
      scheduled: s.denominator,
    });
  }

  const denominator = Math.max(0, scheduled - skipped);
  return {
    datesCount: dates.length,
    activeDays,
    scheduled,
    completed,
    skipped,
    missed,
    denominator,
    percentage: safePercent(completed, denominator),
    avgDailyCompletion:
      dailySeries.filter((d) => d.scheduled > 0).length > 0
        ? Math.round(
            dailySeries.filter((d) => d.scheduled > 0).reduce((acc, d) => acc + d.percentage, 0) /
              dailySeries.filter((d) => d.scheduled > 0).length
          )
        : 0,
    dailySeries,
  };
}

export function getHabitAnalytics(
  state: AppState,
  habit: Habit,
  startKey: string,
  endKey: string
): HabitAnalytics {
  const todayKey = getTodayKey(state.user.timezone);
  const effectiveEnd = endKey > todayKey ? todayKey : endKey;
  const dates = getDateRange(startKey, effectiveEnd);

  let scheduledDays = 0;
  let completedDays = 0;
  let missedDays = 0;
  let skippedDays = 0;
  let targetMetCount = 0;
  const numericValues: number[] = [];

  const monthBuckets = new Map<string, { label: string; completed: number; denominator: number }>();

  for (const dk of dates) {
    if (!isHabitScheduledOnDate(habit, dk, true)) continue;
    scheduledDays++;
    const entry = state.habitEntries[dk]?.[habit.id];
    const d = parseDateKey(dk);
    const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    if (!monthBuckets.has(mKey)) monthBuckets.set(mKey, { label: mLabel, completed: 0, denominator: 0 });
    const bucket = monthBuckets.get(mKey)!;

    if (entry?.status === "skipped") {
      skippedDays++;
    } else {
      bucket.denominator++;
      if (entry?.status === "completed") {
        completedDays++;
        bucket.completed++;
        const v = Number(entry.value || 0);
        numericValues.push(v);
        if (habit.trackingType === "boolean" || habit.trackingType === "avoidance" || v >= (habit.target || 1)) {
          targetMetCount++;
        }
      } else if (entry?.status === "missed" || dk < todayKey) {
        missedDays++;
      }
    }
  }

  const denominator = Math.max(0, scheduledDays - skippedDays);
  const percentage = safePercent(completedDays, denominator);
  const { currentStreak, longestStreak } = calculateHabitStreaks(habit, state.habitEntries, todayKey);

  const totalValue = numericValues.reduce((a, b) => a + b, 0);
  const averageValue = numericValues.length > 0 ? Math.round((totalValue / numericValues.length) * 100) / 100 : 0;
  const highestValue = numericValues.length > 0 ? Math.max(...numericValues) : 0;
  const lowestValue = numericValues.length > 0 ? Math.min(...numericValues) : 0;

  const monthlyConsistency = Array.from(monthBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, b]) => ({
      label: b.label,
      percentage: safePercent(b.completed, b.denominator),
    }));

  const bestMonth =
    monthlyConsistency.length > 0
      ? monthlyConsistency.reduce((best, cur) => (cur.percentage > best.percentage ? cur : best))
      : null;

  // Last 6 weeks consistency
  const weeklyConsistency: { label: string; percentage: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const ref = addDays(todayKey, -i * 7);
    const bounds = getWeekBounds(ref, state.user.firstDayOfWeek);
    const wDates = getDateRange(bounds.start, bounds.end > todayKey ? todayKey : bounds.end);
    let wComp = 0;
    let wDen = 0;
    for (const dk of wDates) {
      if (!isHabitScheduledOnDate(habit, dk, true)) continue;
      const entry = state.habitEntries[dk]?.[habit.id];
      if (entry?.status === "skipped") continue;
      wDen++;
      if (entry?.status === "completed") wComp++;
    }
    const sd = parseDateKey(bounds.start);
    weeklyConsistency.push({
      label: `${MONTH_NAMES[sd.getMonth()]} ${sd.getDate()}`,
      percentage: safePercent(wComp, wDen),
    });
  }

  return {
    habit,
    scheduledDays,
    completedDays,
    missedDays,
    skippedDays,
    denominator,
    percentage,
    currentStreak,
    longestStreak,
    averageDailyProgress:
      habit.trackingType === "boolean" || habit.trackingType === "avoidance" ? percentage : averageValue,
    totalValue,
    averageValue,
    highestValue,
    lowestValue,
    targetAchievementRate: safePercent(targetMetCount, Math.max(completedDays, denominator)),
    bestMonth,
    weeklyConsistency,
    monthlyConsistency,
  };
}

export function getCategoryAnalytics(state: AppState, startKey: string, endKey: string): CategoryAnalytics[] {
  const todayKey = getTodayKey(state.user.timezone);
  const effectiveEnd = endKey > todayKey ? todayKey : endKey;
  const dates = getDateRange(startKey, effectiveEnd);

  return state.categories
    .map((category) => {
      const catHabits = state.habits.filter((h) => h.categoryId === category.id);
      let scheduled = 0;
      let completed = 0;
      let skipped = 0;
      let totalDurationMinutes = 0;

      const habitScores: { name: string; percentage: number }[] = [];

      for (const h of catHabits) {
        let hs = 0;
        let hc = 0;
        let hsk = 0;
        for (const dk of dates) {
          if (!isHabitScheduledOnDate(h, dk, true)) continue;
          hs++;
          const entry = state.habitEntries[dk]?.[h.id];
          if (entry?.status === "skipped") {
            hsk++;
          } else if (entry?.status === "completed") {
            hc++;
            if (h.trackingType === "duration") {
              totalDurationMinutes += Number(entry.value || 0);
            }
          }
        }
        scheduled += hs;
        completed += hc;
        skipped += hsk;
        const hDen = hs - hsk;
        if (hDen > 0) {
          habitScores.push({ name: h.name, percentage: safePercent(hc, hDen) });
        }
      }

      const sorted = habitScores.sort((a, b) => b.percentage - a.percentage);
      return {
        category,
        totalHabits: catHabits.length,
        scheduled,
        completed,
        skipped,
        percentage: safePercent(completed, Math.max(0, scheduled - skipped)),
        totalDurationMinutes,
        bestHabit: sorted[0] || null,
        lowestHabit: sorted.length > 1 ? sorted[sorted.length - 1] : sorted[0] || null,
      };
    })
    .filter((c) => c.totalHabits > 0 || c.completed > 0);
}

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = xs.length;
  if (n < 7) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return 0;
  return Math.round((num / den) * 100) / 100;
}

export function getBehaviouralInsights(state: AppState, startKey: string, endKey: string): BehaviouralInsights {
  const todayKey = getTodayKey(state.user.timezone);
  const effectiveEnd = endKey > todayKey ? todayKey : endKey;
  const dates = getDateRange(startKey, effectiveEnd);

  const weekdayBuckets = Array.from({ length: 7 }, (_, i) => ({
    day: WEEKDAY_NAMES[i],
    short: WEEKDAY_SHORT[i],
    scheduled: 0,
    completed: 0,
  }));

  const weekBuckets = new Map<string, { start: string; end: string; completed: number; denominator: number }>();
  const monthBuckets = new Map<string, { label: string; completed: number; denominator: number }>();

  for (const dk of dates) {
    const sum = getDaySummary(state, dk, { includeArchived: true });
    const d = parseDateKey(dk);
    const dow = d.getDay();
    weekdayBuckets[dow].scheduled += sum.denominator;
    weekdayBuckets[dow].completed += sum.completed;

    const wb = getWeekBounds(dk, state.user.firstDayOfWeek);
    if (!weekBuckets.has(wb.start)) weekBuckets.set(wb.start, { ...wb, completed: 0, denominator: 0 });
    const w = weekBuckets.get(wb.start)!;
    w.completed += sum.completed;
    w.denominator += sum.denominator;

    const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const mLabel = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    if (!monthBuckets.has(mKey)) monthBuckets.set(mKey, { label: mLabel, completed: 0, denominator: 0 });
    const m = monthBuckets.get(mKey)!;
    m.completed += sum.completed;
    m.denominator += sum.denominator;
  }

  const weekdayStats = weekdayBuckets.map((b) => ({
    ...b,
    percentage: safePercent(b.completed, b.scheduled),
  }));
  const activeWeekdays = weekdayStats.filter((w) => w.scheduled > 0);
  const mostProductiveWeekday =
    activeWeekdays.length > 0
      ? activeWeekdays.reduce((best, c) => (c.percentage > best.percentage ? c : best))
      : null;
  const leastConsistentWeekday =
    activeWeekdays.length > 1
      ? activeWeekdays.reduce((low, c) => (c.percentage < low.percentage ? c : low))
      : null;

  const weeksArr = Array.from(weekBuckets.values())
    .filter((w) => w.denominator > 0)
    .map((w) => ({ start: w.start, end: w.end, percentage: safePercent(w.completed, w.denominator) }));
  const bestWeek =
    weeksArr.length > 0 ? weeksArr.reduce((best, c) => (c.percentage > best.percentage ? c : best)) : null;

  const monthsArr = Array.from(monthBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .filter(([, m]) => m.denominator > 0)
    .map(([, m]) => ({ label: m.label, percentage: safePercent(m.completed, m.denominator) }));
  const bestMonth =
    monthsArr.length > 0 ? monthsArr.reduce((best, c) => (c.percentage > best.percentage ? c : best)) : null;

  // Compare this month vs previous month
  const now = new Date();
  const curMonth = getMonthBounds(now.getFullYear(), now.getMonth());
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonth = getMonthBounds(prevMonthDate.getFullYear(), prevMonthDate.getMonth());
  const curStats = getRangeStats(state, curMonth.start, curMonth.end);
  const prevStats = getRangeStats(state, prevMonth.start, prevMonth.end);
  const monthOverMonthDelta =
    prevStats.denominator > 0 ? curStats.percentage - prevStats.percentage : null;

  // Per-habit missed + trend (first half vs second half of range)
  const midIdx = Math.floor(dates.length / 2);
  const firstHalf = dates.slice(0, midIdx);
  const secondHalf = dates.slice(midIdx);

  const missedList: { habitId: string; name: string; missed: number; percentage: number }[] = [];
  const improving: { habitId: string; name: string; delta: number }[] = [];
  const declining: { habitId: string; name: string; delta: number }[] = [];

  for (const h of state.habits.filter((hb) => hb.status !== "archived")) {
    const ha = getHabitAnalytics(state, h, startKey, endKey);
    if (ha.missedDays > 0) {
      missedList.push({ habitId: h.id, name: h.name, missed: ha.missedDays, percentage: ha.percentage });
    }
    if (firstHalf.length >= 3 && secondHalf.length >= 3) {
      let c1 = 0, d1 = 0, c2 = 0, d2 = 0;
      for (const dk of firstHalf) {
        if (!isHabitScheduledOnDate(h, dk, true)) continue;
        const e = state.habitEntries[dk]?.[h.id];
        if (e?.status === "skipped") continue;
        d1++;
        if (e?.status === "completed") c1++;
      }
      for (const dk of secondHalf) {
        if (!isHabitScheduledOnDate(h, dk, true)) continue;
        const e = state.habitEntries[dk]?.[h.id];
        if (e?.status === "skipped") continue;
        d2++;
        if (e?.status === "completed") c2++;
      }
      if (d1 >= 2 && d2 >= 2) {
        const delta = safePercent(c2, d2) - safePercent(c1, d1);
        if (delta >= 10) improving.push({ habitId: h.id, name: h.name, delta });
        if (delta <= -10) declining.push({ habitId: h.id, name: h.name, delta });
      }
    }
  }

  // Pairwise habit correlations (only when >= 10 overlapping scheduled days)
  const correlations: HabitCorrelation[] = [];
  const activeHabits = state.habits.filter((h) => h.status !== "archived").slice(0, 12);
  for (let i = 0; i < activeHabits.length; i++) {
    for (let j = i + 1; j < activeHabits.length; j++) {
      const a = activeHabits[i];
      const b = activeHabits[j];
      const xs: number[] = [];
      const ys: number[] = [];
      for (const dk of dates) {
        if (isHabitScheduledOnDate(a, dk, true) && isHabitScheduledOnDate(b, dk, true)) {
          const ea = state.habitEntries[dk]?.[a.id];
          const eb = state.habitEntries[dk]?.[b.id];
          if (ea?.status === "skipped" || eb?.status === "skipped") continue;
          xs.push(ea?.status === "completed" ? 1 : 0);
          ys.push(eb?.status === "completed" ? 1 : 0);
        }
      }
      if (xs.length >= 10) {
        const r = pearsonCorrelation(xs, ys);
        if (Math.abs(r) >= 0.35) {
          correlations.push({ habitA: a.name, habitB: b.name, coefficient: r, sampleSize: xs.length });
        }
      }
    }
  }

  return {
    weekdayStats,
    mostProductiveWeekday,
    leastConsistentWeekday,
    bestWeek,
    bestMonth,
    frequentlyMissed: missedList.sort((a, b) => b.missed - a.missed).slice(0, 5),
    improvingHabits: improving.sort((a, b) => b.delta - a.delta).slice(0, 5),
    decliningHabits: declining.sort((a, b) => a.delta - b.delta).slice(0, 5),
    monthOverMonthDelta,
    correlations: correlations.sort((a, b) => Math.abs(b.coefficient) - Math.abs(a.coefficient)).slice(0, 6),
  };
}

export function getGoalEffectiveProgress(state: AppState, goal: Goal): number {
  if (goal.type === "milestone" && goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.completed).length;
    return goal.target > 0 ? Math.round((done / goal.milestones.length) * goal.target) : done;
  }

  let linkedContribution = 0;
  if (goal.habitContributionMode !== "none" && goal.linkedHabitIds.length > 0) {
    const fromDate = goal.countHabitsFromDate || "";
    const countedKeys = new Set<string>();
    for (const [dateKey, dayMap] of Object.entries(state.habitEntries)) {
      if (fromDate && dateKey < fromDate) continue;
      for (const hid of goal.linkedHabitIds) {
        const key = `${dateKey}::${hid}`;
        if (countedKeys.has(key)) continue;
        const entry = dayMap[hid];
        if (entry?.status === "completed") {
          countedKeys.add(key);
          linkedContribution += goal.habitContributionMode === "count" ? 1 : Number(entry.value || 1);
        }
      }
    }
  }

  return Math.max(0, Number(goal.currentValue || 0) + linkedContribution);
}

export function getMonthlyReport(state: AppState, year: number, month: number) {
  const bounds = getMonthBounds(year, month);
  const stats = getRangeStats(state, bounds.start, bounds.end);
  const prevDate = new Date(year, month - 1, 1);
  const prevBounds = getMonthBounds(prevDate.getFullYear(), prevDate.getMonth());
  const prevStats = getRangeStats(state, prevBounds.start, prevBounds.end);

  const habitReports = state.habits
    .filter((h) => h.status !== "archived")
    .map((h) => getHabitAnalytics(state, h, bounds.start, bounds.end))
    .sort((a, b) => b.percentage - a.percentage);

  const categoryPerformance = getCategoryAnalytics(state, bounds.start, bounds.end);
  const longestStreak = habitReports.reduce((max, h) => Math.max(max, h.longestStreak), 0);

  return {
    title: `${MONTH_NAMES[month]} ${year}`,
    score: stats.percentage,
    totalCompletions: stats.completed,
    missed: stats.missed,
    skipped: stats.skipped,
    bestHabits: habitReports.slice(0, 3),
    needsImprovement: habitReports.slice().reverse().filter((h) => h.denominator > 0 && h.percentage < 75).slice(0, 3),
    categoryPerformance,
    longestStreak,
    previousMonthDelta: prevStats.denominator > 0 ? stats.percentage - prevStats.percentage : null,
    daysInMonth: getDaysInMonth(year, month),
  };
}

export function getYearlyReport(state: AppState, year: number) {
  const startKey = `${year}-01-01`;
  const endKey = `${year}-12-31`;
  const stats = getRangeStats(state, startKey, endKey);

  const monthlyBreakdown = Array.from({ length: 12 }, (_, m) => {
    const b = getMonthBounds(year, m);
    const ms = getRangeStats(state, b.start, b.end);
    return {
      month: MONTH_NAMES[m],
      percentage: ms.percentage,
      completed: ms.completed,
      denominator: ms.denominator,
    };
  });

  const activeMonths = monthlyBreakdown.filter((m) => m.denominator > 0);
  const bestMonth =
    activeMonths.length > 0 ? activeMonths.reduce((a, b) => (b.percentage > a.percentage ? b : a)) : null;
  const worstMonth =
    activeMonths.length > 1 ? activeMonths.reduce((a, b) => (b.percentage < a.percentage ? b : a)) : null;

  const habitReports = state.habits.map((h) => getHabitAnalytics(state, h, startKey, endKey));
  const mostConsistentHabit =
    habitReports.filter((h) => h.denominator > 0).sort((a, b) => b.percentage - a.percentage)[0] || null;
  const longestStreak = habitReports.reduce((max, h) => Math.max(max, h.longestStreak), 0);

  // Most improved habit: H2 vs H1 of the year
  const improvements = state.habits.map((h) => {
    const a1 = getHabitAnalytics(state, h, `${year}-01-01`, `${year}-06-30`);
    const a2 = getHabitAnalytics(state, h, `${year}-07-01`, `${year}-12-31`);
    return { name: h.name, delta: a1.denominator > 0 && a2.denominator > 0 ? a2.percentage - a1.percentage : 0 };
  });
  const mostImproved = improvements.sort((a, b) => b.delta - a.delta)[0];

  const goalsAchieved = state.goals.filter(
    (g) => g.status === "completed" && (g.completedAt?.startsWith(String(year)) || !g.completedAt)
  ).length;

  const focusMinutes = state.focusSessions
    .filter((f) => f.type === "focus" && f.dateKey.startsWith(String(year)))
    .reduce((sum, f) => sum + f.durationMinutes, 0);

  const habitDurationMinutes = state.habits
    .filter((h) => h.trackingType === "duration")
    .reduce((sum, h) => {
      let s = 0;
      for (const [dk, dm] of Object.entries(state.habitEntries)) {
        if (!dk.startsWith(String(year))) continue;
        const e = dm[h.id];
        if (e?.status === "completed") s += Number(e.value || 0);
      }
      return sum + s;
    }, 0);

  return {
    year,
    totalActiveDays: stats.activeDays,
    overallConsistency: stats.percentage,
    totalCompletions: stats.completed,
    bestMonth,
    worstMonth,
    longestStreak,
    mostConsistentHabit,
    mostImprovedHabit: mostImproved && mostImproved.delta > 0 ? mostImproved : null,
    categoryPerformance: getCategoryAnalytics(state, startKey, endKey),
    goalsAchieved,
    timeInvestedMinutes: focusMinutes + habitDurationMinutes,
    monthlyBreakdown,
  };
}
