import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronUp,
  Flame,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HabitIcon } from "@/components/HabitIcon";
import { EntryInput } from "@/components/EntryInput";
import { BadgeCard } from "@/components/BadgeCard";
import { HabitFormDialog } from "@/components/HabitFormDialog";
import { useAppStore } from "@/lib/store";
import {
  calculateGlobalStreak,
  calculateHabitStreaks,
  getDaySummary,
  getGoalEffectiveProgress,
  getRangeStats,
} from "@/lib/analytics";
import { getAllBadges } from "@/lib/gamification";
import { getTodaysReminders } from "@/lib/reminders";
import {
  addDays,
  formatReadableDate,
  formatTargetLabel,
  getMonthBounds,
  getWeekBounds,
  isHabitScheduledOnDate,
} from "@/lib/schedule";
import { DEFAULT_DASHBOARD_WIDGETS, getCurrencySymbol } from "@/lib/defaults";
import type { DashboardWidgetType } from "@/types";

export const Dashboard = () => {
  const {
    state,
    todayKey,
    totalPoints,
    levelInfo,
    setHabitEntry,
    clearHabitEntry,
    updateDashboardLayout,
  } = useAppStore();

  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "pending" | "skipped">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [habitModalOpen, setHabitModalOpen] = useState(false);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const todaySummary = useMemo(() => getDaySummary(state, todayKey, { includeArchived: false }), [state, todayKey]);
  const globalStreak = useMemo(() => calculateGlobalStreak(state, todayKey), [state, todayKey]);

  const scheduledToday = useMemo(
    () =>
      state.habits
        .filter((h) => h.status === "active" && isHabitScheduledOnDate(h, todayKey))
        .sort((a, b) => a.order - b.order),
    [state.habits, todayKey]
  );

  const filteredToday = useMemo(() => {
    return scheduledToday.filter((h) => {
      if (categoryFilter !== "all" && h.categoryId !== categoryFilter) return false;
      const entry = state.habitEntries[todayKey]?.[h.id];
      if (statusFilter === "completed") return entry?.status === "completed";
      if (statusFilter === "skipped") return entry?.status === "skipped";
      if (statusFilter === "pending") return !entry || (entry.status !== "completed" && entry.status !== "skipped");
      return true;
    });
  }, [scheduledToday, categoryFilter, statusFilter, state.habitEntries, todayKey]);

  const weekData = useMemo(() => {
    const bounds = getWeekBounds(todayKey, state.user.firstDayOfWeek);
    const days = Array.from({ length: 7 }, (_, i) => {
      const dk = addDays(bounds.start, i);
      return getDaySummary(state, dk, { includeArchived: false });
    });
    const stats = getRangeStats(state, bounds.start, bounds.end);
    return { days, stats };
  }, [state, todayKey]);

  const monthScore = useMemo(() => {
    const d = new Date();
    const bounds = getMonthBounds(d.getFullYear(), d.getMonth());
    return getRangeStats(state, bounds.start, bounds.end).percentage;
  }, [state]);

  const topStreaks = useMemo(() => {
    return state.habits
      .filter((h) => h.status === "active")
      .map((h) => ({
        habit: h,
        ...calculateHabitStreaks(h, state.habitEntries, todayKey),
      }))
      .sort((a, b) => b.currentStreak - a.currentStreak)
      .slice(0, 4);
  }, [state.habits, state.habitEntries, todayKey]);

  const activeGoals = useMemo(
    () => state.goals.filter((g) => g.status === "active").slice(0, 3),
    [state.goals]
  );

  const allBadges = useMemo(() => getAllBadges(state), [state]);
  const unlockedBadges = useMemo(() => {
    return allBadges
      .filter((b) => Boolean(state.userBadges[b.id]))
      .sort((a, b) =>
        (state.userBadges[b.id]?.unlockedAt || "").localeCompare(
          state.userBadges[a.id]?.unlockedAt || ""
        )
      );
  }, [allBadges, state.userBadges]);

  const recentBadges = unlockedBadges.slice(0, 3);
  const reminders = useMemo(() => getTodaysReminders(state).slice(0, 4), [state]);

  const financeThisMonth = useMemo(() => {
    const prefix = todayKey.slice(0, 7);
    const txs = state.financeTransactions.filter((t) => t.dateKey.startsWith(prefix));
    const income = txs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
    return { income, expense, savings: income - expense };
  }, [state.financeTransactions, todayKey]);

  const latestJournal = state.journalEntries[0];
  const currencySymbol = getCurrencySymbol(state.preferences.currency);

  const orderedWidgets = useMemo(
    () => [...state.dashboardLayout].sort((a, b) => a.order - b.order),
    [state.dashboardLayout]
  );

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedWidgets.length) return;
    const next = [...orderedWidgets];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateDashboardLayout(next.map((w, i) => ({ ...w, order: i })));
  };

  const toggleWidget = (type: DashboardWidgetType, visible: boolean) => {
    updateDashboardLayout(
      orderedWidgets.map((w) => (w.type === type ? { ...w, visible } : w))
    );
  };

  const renderWidget = (type: DashboardWidgetType) => {
    switch (type) {
      case "daily_progress":
        return (
          <div key={type} className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Completed Today", value: todaySummary.completed, sub: `of ${todaySummary.denominator} scheduled` },
              { label: "Pending", value: todaySummary.pending, sub: todaySummary.skipped > 0 ? `${todaySummary.skipped} skipped` : "remaining today" },
              { label: "Current Streak", value: `${globalStreak.current}d`, sub: `Best: ${globalStreak.longest}d` },
              { label: "Daily Progress", value: `${todaySummary.percentage}%`, sub: todaySummary.percentage === 100 && todaySummary.denominator > 0 ? "All done today!" : "keep going" },
            ].map((card) => (
              <div key={card.label} className="soft-card card-pad">
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="font-display text-2xl font-semibold text-foreground mt-1">
                  {card.value}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{card.sub}</p>
              </div>
            ))}
          </div>
        );

      case "todays_habits":
        return (
          <section key={type} className="soft-card card-pad space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-foreground">
                  Today&apos;s Habits
                </h2>
                <p className="text-xs text-muted-foreground">
                  {scheduledToday.length} scheduled for today
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center bg-muted rounded-lg p-0.5 text-xs">
                  {(["all", "pending", "completed", "skipped"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilter(f)}
                      className={`px-2.5 py-1 rounded-md capitalize font-medium transition-colors ${
                        statusFilter === f
                          ? "bg-card text-foreground shadow-soft"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-8 w-36 text-xs">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    {state.categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" className="h-8" onClick={() => setHabitModalOpen(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add
                </Button>
              </div>
            </div>

            {state.habits.filter((h) => h.status === "active").length === 0 ? (
              <div className="text-center py-8 border border-dashed border-border rounded-xl">
                <p className="text-sm text-muted-foreground mb-3">
                  No habits created yet. Add your first habit to begin tracking.
                </p>
                <Button variant="outline" size="sm" onClick={() => setHabitModalOpen(true)}>
                  <Plus className="w-4 h-4 mr-1.5" /> Create Your First Habit
                </Button>
              </div>
            ) : filteredToday.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No habits match the current filter.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {filteredToday.map((habit) => {
                  const entry = state.habitEntries[todayKey]?.[habit.id];
                  const cat = state.categories.find((c) => c.id === habit.categoryId);
                  return (
                    <div
                      key={habit.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <HabitIcon icon={habit.icon} color={habit.color} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{habit.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {cat?.name || "General"} · {formatTargetLabel(habit)}
                          </p>
                        </div>
                      </div>
                      <EntryInput
                        habit={habit}
                        entry={entry}
                        dateKey={todayKey}
                        onSave={(status, val, notes) =>
                          setHabitEntry(todayKey, habit.id, status, val, notes)
                        }
                        onClear={() => clearHabitEntry(todayKey, habit.id)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case "weekly_progress":
        return (
          <section key={type} className="soft-card card-pad">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-foreground">
                  Weekly Overview
                </h2>
                <p className="text-xs text-muted-foreground">
                  {weekData.stats.percentage}% consistency this week
                </p>
              </div>
              <Link to="/calendar" className="text-xs text-primary hover:underline flex items-center gap-1">
                Calendar <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {weekData.days.map((d) => {
                const dateObj = new Date(`${d.dateKey}T12:00:00`);
                const label = dateObj.toLocaleDateString(undefined, { weekday: "short" });
                const isToday = d.dateKey === todayKey;
                return (
                  <div
                    key={d.dateKey}
                    className={`rounded-lg border p-2 text-center ${
                      isToday ? "border-primary bg-primary/5" : "border-border bg-background"
                    }`}
                  >
                    <p className="text-[11px] text-muted-foreground">{label}</p>
                    <div className="h-12 flex items-end justify-center my-1.5">
                      <div className="w-4 h-full bg-muted rounded-sm overflow-hidden flex items-end">
                        <div
                          className="w-full bg-primary rounded-sm transition-all"
                          style={{ height: `${d.percentage}%` }}
                        />
                      </div>
                    </div>
                    <p className="text-[11px] font-medium text-foreground">{d.percentage}%</p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "monthly_score":
        return (
          <section key={type} className="soft-card card-pad flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">Monthly Score</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Current month completion across scheduled habits
              </p>
              <Link to="/analysis" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-3">
                View analytics <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="relative w-20 h-20 shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="9" fill="none" className="text-muted" />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="currentColor"
                  strokeWidth="9"
                  fill="none"
                  strokeLinecap="round"
                  className="text-primary transition-all duration-500"
                  strokeDasharray={251.2}
                  strokeDashoffset={251.2 - (251.2 * monthScore) / 100}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-semibold">
                {monthScore}%
              </span>
            </div>
          </section>
        );

      case "goals":
        if (!state.preferences.enabledModules.goals) return null;
        return (
          <section key={type} className="soft-card card-pad space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
                <Target className="w-4 h-4 text-primary" /> Active Goals
              </h2>
              <Link to="/goals" className="text-xs text-primary hover:underline flex items-center gap-1">
                Manage <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {activeGoals.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                No active goals yet. Create one to track long-term milestones.
              </p>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((goal) => {
                  const cur = getGoalEffectiveProgress(state, goal);
                  const pct = goal.target > 0 ? Math.min(100, Math.round((cur / goal.target) * 100)) : 0;
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-foreground truncate">{goal.name}</span>
                        <span className="text-muted-foreground shrink-0 ml-2">
                          {cur}/{goal.target} {goal.unit} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );

      case "achievements":
        if (!state.preferences.gamification.enabled || !state.preferences.gamification.badgesEnabled) return null;
        return (
          <section key={type} className="soft-card card-pad space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-primary" /> My Achievements
                </h2>
                <p className="text-xs text-muted-foreground">
                  {unlockedBadges.length} / {allBadges.length} badges collected
                </p>
              </div>
              <Link to="/badges" className="text-xs text-primary hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {recentBadges.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                Complete your first habit to unlock your first badge.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {recentBadges.map((b) => (
                  <BadgeCard key={b.id} badge={b} unlocked={state.userBadges[b.id]} compact />
                ))}
              </div>
            )}
          </section>
        );

      case "points_level":
        if (!state.preferences.gamification.enabled || !state.preferences.gamification.pointsEnabled) return null;
        return (
          <section key={type} className="soft-card card-pad">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="font-display text-sm font-semibold text-foreground">
                  Level {levelInfo.current.level}: {levelInfo.current.title}
                </span>
              </div>
              <span className="text-sm font-semibold text-primary">{totalPoints} pts</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {levelInfo.next
                ? `${levelInfo.pointsForNext} pts to Level ${levelInfo.next.level} (${levelInfo.next.title})`
                : "Max level achieved!"}
            </p>
          </section>
        );

      case "current_streaks":
        return (
          <section key={type} className="soft-card card-pad space-y-2.5">
            <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
              <Flame className="w-4 h-4 text-primary" /> Current Streaks
            </h2>
            {topStreaks.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active streaks yet.</p>
            ) : (
              <div className="space-y-2">
                {topStreaks.map(({ habit, currentStreak, longestStreak }) => (
                  <div key={habit.id} className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground truncate">{habit.name}</span>
                    <span className="text-muted-foreground shrink-0">
                      <strong className="text-foreground">{currentStreak}d</strong> · best {longestStreak}d
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case "active_habits":
        return (
          <section key={type} className="soft-card card-pad">
            <h2 className="font-display text-base font-semibold text-foreground mb-2">
              Active Habits by Category
            </h2>
            <div className="flex flex-wrap gap-2">
              {state.categories.map((cat) => {
                const count = state.habits.filter(
                  (h) => h.status === "active" && h.categoryId === cat.id
                ).length;
                if (count === 0) return null;
                return (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background text-xs"
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: cat.color }} />
                    {cat.name}: <strong>{count}</strong>
                  </span>
                );
              })}
            </div>
          </section>
        );

      case "upcoming_reminders":
        return (
          <section key={type} className="soft-card card-pad space-y-2.5">
            <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" /> Upcoming Reminders
            </h2>
            {reminders.length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending reminders for today.</p>
            ) : (
              <div className="space-y-2">
                {reminders.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs">
                    <div>
                      <p className="font-medium text-foreground">{r.title}</p>
                      <p className="text-[11px] text-muted-foreground">{r.subtitle}</p>
                    </div>
                    <span className="font-mono text-muted-foreground">{r.time}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case "journal":
        if (!state.preferences.enabledModules.journal) return null;
        return (
          <section key={type} className="soft-card card-pad space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-foreground">Journal Snapshot</h2>
              <Link to="/journal" className="text-xs text-primary hover:underline">Open</Link>
            </div>
            {latestJournal ? (
              <div>
                <p className="text-sm font-medium text-foreground">{latestJournal.title || "Untitled"}</p>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{latestJournal.content}</p>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No reflections logged yet.</p>
            )}
          </section>
        );

      case "finance_summary":
        if (!state.preferences.enabledModules.finance) return null;
        return (
          <section key={type} className="soft-card card-pad space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-foreground">Finance Summary</h2>
              <Link to="/finance" className="text-xs text-primary hover:underline">Open</Link>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <p className="text-muted-foreground">Income</p>
                <p className="font-semibold text-foreground">{currencySymbol}{financeThisMonth.income.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Expenses</p>
                <p className="font-semibold text-foreground">{currencySymbol}{financeThisMonth.expense.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Net</p>
                <p className="font-semibold text-primary">{currencySymbol}{financeThisMonth.savings.toLocaleString()}</p>
              </div>
            </div>
          </section>
        );

      case "calendar":
        return (
          <section key={type} className="soft-card card-pad flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-foreground">Calendar & Heatmap</h2>
              <p className="text-xs text-muted-foreground">Explore history and edit past dates</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/calendar">Open Calendar</Link>
            </Button>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <Layout>
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            {formatReadableDate(todayKey, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground mt-0.5">
            {greeting()}, {state.user.name || "there"}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground">
            Today: <span className="text-primary font-semibold">{todaySummary.percentage}%</span>
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm">
                <SlidersHorizontal className="w-3.5 h-3.5 mr-1.5" />
                Customise
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader className="text-left mb-4">
                <SheetTitle className="font-display">Dashboard Widgets</SheetTitle>
              </SheetHeader>
              <p className="text-xs text-muted-foreground mb-4">
                Toggle and reorder the widgets shown on your dashboard.
              </p>
              <div className="space-y-2">
                {orderedWidgets.map((w, idx) => {
                  const meta = DEFAULT_DASHBOARD_WIDGETS.find((d) => d.type === w.type);
                  return (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-background"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-foreground">{meta?.label || w.type}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveWidget(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWidget(idx, 1)}
                          disabled={idx === orderedWidgets.length - 1}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <Switch
                          checked={w.visible}
                          onCheckedChange={(v) => toggleWidget(w.type, v)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Modular Widgets */}
      <div className="space-y-5">
        {orderedWidgets.filter((w) => w.visible).map((w) => renderWidget(w.type))}
      </div>

      <HabitFormDialog open={habitModalOpen} onOpenChange={setHabitModalOpen} />
    </Layout>
  );
};
