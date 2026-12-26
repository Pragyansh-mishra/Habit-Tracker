import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Printer, TrendingDown, TrendingUp } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { YearlyHeatmap } from "@/components/YearlyHeatmap";
import { HabitIcon } from "@/components/HabitIcon";
import { HabitAnalyticsDialog } from "@/components/HabitAnalyticsDialog";
import { useAppStore } from "@/lib/store";
import {
  calculateGlobalStreak,
  getBehaviouralInsights,
  getCategoryAnalytics,
  getGoalEffectiveProgress,
  getHabitAnalytics,
  getMonthlyReport,
  getRangeStats,
  getYearlyReport,
  type HabitAnalytics,
} from "@/lib/analytics";
import { addDays, formatDateKey, formatDuration, getMonthBounds } from "@/lib/schedule";
import { downloadFile, exportHabitEntriesCsv } from "@/lib/storage";

type DatePreset =
  | "7d"
  | "30d"
  | "current_month"
  | "previous_month"
  | "current_quarter"
  | "current_year"
  | "previous_year"
  | "custom";

export const Analysis = () => {
  const { state, todayKey } = useAppStore();
  const now = new Date();
  const [preset, setPreset] = useState<DatePreset>("30d");
  const [customStart, setCustomStart] = useState(addDays(todayKey, -29));
  const [customEnd, setCustomEnd] = useState(todayKey);
  const [selectedHabitAnalytics, setSelectedHabitAnalytics] = useState<HabitAnalytics | null>(null);

  const range = useMemo(() => {
    const y = now.getFullYear();
    const m = now.getMonth();
    switch (preset) {
      case "7d":
        return { start: addDays(todayKey, -6), end: todayKey };
      case "30d":
        return { start: addDays(todayKey, -29), end: todayKey };
      case "current_month": {
        const b = getMonthBounds(y, m);
        return { start: b.start, end: b.end };
      }
      case "previous_month": {
        const pd = new Date(y, m - 1, 1);
        const b = getMonthBounds(pd.getFullYear(), pd.getMonth());
        return { start: b.start, end: b.end };
      }
      case "current_quarter": {
        const qStartMonth = Math.floor(m / 3) * 3;
        return {
          start: formatDateKey(new Date(y, qStartMonth, 1)),
          end: formatDateKey(new Date(y, qStartMonth + 3, 0)),
        };
      }
      case "current_year":
        return { start: `${y}-01-01`, end: `${y}-12-31` };
      case "previous_year":
        return { start: `${y - 1}-01-01`, end: `${y - 1}-12-31` };
      case "custom":
        return { start: customStart, end: customEnd };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, todayKey, customStart, customEnd]);

  const rangeStats = useMemo(() => getRangeStats(state, range.start, range.end), [state, range]);
  const globalStreak = useMemo(() => calculateGlobalStreak(state, todayKey), [state, todayKey]);

  const habitAnalyticsList = useMemo(
    () =>
      state.habits
        .filter((h) => h.status !== "archived")
        .map((h) => getHabitAnalytics(state, h, range.start, range.end))
        .sort((a, b) => b.percentage - a.percentage),
    [state, range]
  );

  const bestHabit = habitAnalyticsList.find((h) => h.denominator > 0) || null;
  const needsWorkHabit =
    habitAnalyticsList.length > 1
      ? [...habitAnalyticsList].reverse().find((h) => h.denominator > 0) || null
      : null;

  const categoryStats = useMemo(() => getCategoryAnalytics(state, range.start, range.end), [state, range]);
  const insights = useMemo(() => getBehaviouralInsights(state, range.start, range.end), [state, range]);
  const nowYear = now.getFullYear();
  const nowMonth = now.getMonth();
  const monthlyReport = useMemo(() => getMonthlyReport(state, nowYear, nowMonth), [state, nowYear, nowMonth]);
  const yearlyReport = useMemo(() => getYearlyReport(state, nowYear), [state, nowYear]);

  const statusDonut = useMemo(
    () => [
      { name: "Completed", value: rangeStats.completed, color: "#2A9D8F" },
      { name: "Missed", value: rangeStats.missed, color: "#D06C5A" },
      { name: "Skipped", value: rangeStats.skipped, color: "#94A3B8" },
    ].filter((d) => d.value > 0),
    [rangeStats]
  );

  const goalChartData = useMemo(
    () =>
      state.goals.slice(0, 8).map((g) => {
        const cur = getGoalEffectiveProgress(state, g);
        return {
          name: g.name.length > 14 ? `${g.name.slice(0, 14)}…` : g.name,
          progress: g.target > 0 ? Math.min(100, Math.round((cur / g.target) * 100)) : 0,
        };
      }),
    [state]
  );

  const exportCsv = () => {
    const csv = exportHabitEntriesCsv(state);
    downloadFile(`my-progress-analytics-${todayKey}.csv`, csv, "text/csv;charset=utf-8;");
  };

  return (
    <Layout>
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Accurate consistency excluding skipped, rest, and unscheduled days
          </p>
        </div>

        <div className="no-print flex items-center gap-2 flex-wrap">
          <Select value={preset} onValueChange={(v) => setPreset(v as DatePreset)}>
            <SelectTrigger className="h-9 w-44 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="current_month">Current month</SelectItem>
              <SelectItem value="previous_month">Previous month</SelectItem>
              <SelectItem value="current_quarter">Current quarter</SelectItem>
              <SelectItem value="current_year">Current year</SelectItem>
              <SelectItem value="previous_year">Previous year</SelectItem>
              <SelectItem value="custom">Custom range</SelectItem>
            </SelectContent>
          </Select>

          {preset === "custom" && (
            <>
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-9 w-36 text-xs"
              />
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-9 w-36 text-xs"
              />
            </>
          )}

          <Button variant="outline" size="sm" className="h-9" onClick={exportCsv}>
            <Download className="w-3.5 h-3.5 mr-1.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" className="h-9" onClick={() => window.print()}>
            <Printer className="w-3.5 h-3.5 mr-1.5" /> PDF
          </Button>
        </div>
      </header>

      {/* Global KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Overall Consistency", value: `${rangeStats.percentage}%`, sub: `Avg daily: ${rangeStats.avgDailyCompletion}%` },
          { label: "Total Completions", value: rangeStats.completed, sub: `${rangeStats.skipped} skipped excluded` },
          { label: "Current / Longest Streak", value: `${globalStreak.current}d / ${globalStreak.longest}d`, sub: `${habitAnalyticsList.length} active habits` },
          {
            label: "Best Performing",
            value: bestHabit ? bestHabit.habit.name : "—",
            sub: needsWorkHabit ? `Focus: ${needsWorkHabit.habit.name}` : "Add more habits",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="soft-card p-4">
            <p className="text-xs text-muted-foreground">{kpi.label}</p>
            <p className="font-display text-xl font-semibold text-foreground mt-1 truncate">{kpi.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="overview" className="space-y-5">
        <TabsList className="no-print flex-wrap h-auto">
          <TabsTrigger value="overview">Overview & Charts</TabsTrigger>
          <TabsTrigger value="habits">Habits</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="insights">Behavioural</TabsTrigger>
          <TabsTrigger value="reports">Monthly & Yearly</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 soft-card p-5">
              <h2 className="font-display text-base font-semibold mb-3">Consistency Trend</h2>
              {rangeStats.dailySeries.length === 0 ? (
                <p className="text-sm text-muted-foreground py-12 text-center">No data for this period.</p>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rangeStats.dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" interval="preserveStartEnd" />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="percentage"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2}
                        dot={rangeStats.dailySeries.length <= 31}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="soft-card p-5">
              <h2 className="font-display text-base font-semibold mb-3">Entry Breakdown</h2>
              {statusDonut.length === 0 ? (
                <p className="text-sm text-muted-foreground py-12 text-center">No entries logged yet.</p>
              ) : (
                <div className="h-60 flex flex-col items-center justify-center">
                  <ResponsiveContainer width="100%" height="80%">
                    <PieChart>
                      <Pie
                        data={statusDonut}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={48}
                        outerRadius={72}
                        paddingAngle={3}
                      >
                        {statusDonut.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex gap-3 text-xs text-muted-foreground">
                    {statusDonut.map((s) => (
                      <span key={s.name} className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                        {s.name}: {s.value}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">
              {now.getFullYear()} Contribution Heatmap
            </h2>
            <YearlyHeatmap year={now.getFullYear()} />
          </div>

          {goalChartData.length > 0 && (
            <div className="soft-card p-5">
              <h2 className="font-display text-base font-semibold mb-3">Goal Progress (%)</h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={goalChartData} layout="vertical" margin={{ left: 24 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
                    <Tooltip />
                    <Bar dataKey="progress" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </TabsContent>

        {/* HABITS */}
        <TabsContent value="habits">
          <div className="soft-card p-5 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold">Individual Habit Analytics</h2>
              <p className="text-xs text-muted-foreground">Click any habit row for detailed stats and charts</p>
            </div>
            {habitAnalyticsList.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No active habits yet.</p>
            ) : (
              <div className="space-y-2.5">
                {habitAnalyticsList.map((ha) => (
                  <button
                    key={ha.habit.id}
                    type="button"
                    onClick={() => setSelectedHabitAnalytics(ha)}
                    className="w-full text-left p-3.5 rounded-xl border border-border hover:border-primary/40 transition-colors space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <HabitIcon icon={ha.habit.icon} color={ha.habit.color} size="sm" />
                        <span className="font-medium text-sm truncate">{ha.habit.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-primary shrink-0">{ha.percentage}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${ha.percentage}%`, backgroundColor: ha.habit.color }}
                      />
                    </div>
                    <div className="flex items-center gap-4 text-[11px] text-muted-foreground flex-wrap">
                      <span>{ha.completedDays} completed</span>
                      <span>{ha.missedDays} missed</span>
                      <span>{ha.skippedDays} skipped</span>
                      <span>Streak: {ha.currentStreak}d (best {ha.longestStreak}d)</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* CATEGORIES */}
        <TabsContent value="categories" className="space-y-5">
          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Category Comparison</h2>
            {categoryStats.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No category activity yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.map((c) => ({ name: c.category.name, percentage: c.percentage, color: c.category.color }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="percentage" radius={[4, 4, 0, 0]}>
                      {categoryStats.map((c) => (
                        <Cell key={c.category.id} fill={c.category.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {categoryStats.map((c) => (
              <div key={c.category.id} className="soft-card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HabitIcon icon={c.category.icon} color={c.category.color} size="sm" />
                    <span className="font-medium text-sm">{c.category.name}</span>
                  </div>
                  <span className="font-semibold text-sm text-primary">{c.percentage}%</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                  <span>Habits: {c.totalHabits}</span>
                  <span>Completions: {c.completed}</span>
                  <span>Duration: {formatDuration(c.totalDurationMinutes)}</span>
                  <span className="truncate">Best: {c.bestHabit?.name || "—"}</span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* BEHAVIOURAL */}
        <TabsContent value="insights" className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Most Productive Day", value: insights.mostProductiveWeekday ? `${insights.mostProductiveWeekday.day} (${insights.mostProductiveWeekday.percentage}%)` : "—" },
              { label: "Least Consistent Day", value: insights.leastConsistentWeekday ? `${insights.leastConsistentWeekday.day} (${insights.leastConsistentWeekday.percentage}%)` : "—" },
              { label: "Best Week", value: insights.bestWeek ? `${insights.bestWeek.percentage}% (${insights.bestWeek.start})` : "—" },
              {
                label: "Month-over-Month",
                value:
                  insights.monthOverMonthDelta !== null
                    ? `${insights.monthOverMonthDelta >= 0 ? "+" : ""}${insights.monthOverMonthDelta}%`
                    : "Need more data",
              },
            ].map((item) => (
              <div key={item.label} className="soft-card p-4">
                <p className="text-xs text-muted-foreground">{item.label}</p>
                <p className="font-display text-sm font-semibold mt-1 truncate">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Weekday Consistency</h2>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={insights.weekdayStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="short" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="soft-card p-4 space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-600" /> Improving Habits
              </h3>
              {insights.improvingHabits.length === 0 ? (
                <p className="text-xs text-muted-foreground">Log more days to reveal positive trends.</p>
              ) : (
                insights.improvingHabits.map((h) => (
                  <div key={h.habitId} className="flex items-center justify-between text-xs">
                    <span>{h.name}</span>
                    <span className="font-semibold text-emerald-600">+{h.delta}%</span>
                  </div>
                ))
              )}
            </div>
            <div className="soft-card p-4 space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <TrendingDown className="w-4 h-4 text-destructive" /> Declining Habits
              </h3>
              {insights.decliningHabits.length === 0 ? (
                <p className="text-xs text-muted-foreground">No significant declines detected.</p>
              ) : (
                insights.decliningHabits.map((h) => (
                  <div key={h.habitId} className="flex items-center justify-between text-xs">
                    <span>{h.name}</span>
                    <span className="font-semibold text-destructive">{h.delta}%</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {insights.correlations.length > 0 && (
            <div className="soft-card p-4 space-y-2">
              <h3 className="text-sm font-semibold">Habit Correlations</h3>
              <p className="text-[11px] text-muted-foreground">
                Statistical co-occurrence observed across ≥10 overlapping scheduled days. Correlation does not imply causation.
              </p>
              <div className="space-y-1.5 pt-1">
                {insights.correlations.map((c, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs border-b border-border last:border-0 pb-1.5">
                    <span>
                      <strong>{c.habitA}</strong> &amp; <strong>{c.habitB}</strong> (n={c.sampleSize})
                    </span>
                    <span className="font-mono text-muted-foreground">
                      r = {c.coefficient > 0 ? `+${c.coefficient}` : c.coefficient}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </TabsContent>

        {/* MONTHLY & YEARLY REPORTS */}
        <TabsContent value="reports" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="soft-card p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">Monthly Report · {monthlyReport.title}</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Monthly Score</p>
                <p className="text-xl font-display font-semibold text-primary">{monthlyReport.score}%</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Longest Streak</p>
                <p className="text-xl font-display font-semibold">{monthlyReport.longestStreak}d</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Completions</p>
                <p className="font-semibold text-sm">{monthlyReport.totalCompletions}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Missed / Skipped</p>
                <p className="font-semibold text-sm">{monthlyReport.missed} / {monthlyReport.skipped}</p>
              </div>
            </div>
            {monthlyReport.previousMonthDelta !== null && (
              <p className="text-xs text-muted-foreground">
                Compared to previous month:{" "}
                <strong className={monthlyReport.previousMonthDelta >= 0 ? "text-primary" : "text-destructive"}>
                  {monthlyReport.previousMonthDelta >= 0 ? "+" : ""}
                  {monthlyReport.previousMonthDelta}%
                </strong>
              </p>
            )}
            <div className="text-xs space-y-1">
              <p className="font-medium text-foreground">Top habits:</p>
              {monthlyReport.bestHabits.length === 0 ? (
                <p className="text-muted-foreground">No habits recorded yet.</p>
              ) : (
                monthlyReport.bestHabits.map((h) => (
                  <p key={h.habit.id} className="text-muted-foreground">
                    • {h.habit.name} — {h.percentage}%
                  </p>
                ))
              )}
            </div>
          </div>

          <div className="soft-card p-5 space-y-3">
            <h2 className="font-display text-lg font-semibold">Yearly Report · {yearlyReport.year}</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Overall Consistency</p>
                <p className="text-xl font-display font-semibold text-primary">{yearlyReport.overallConsistency}%</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Active Days</p>
                <p className="text-xl font-display font-semibold">{yearlyReport.totalActiveDays}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Total Completions</p>
                <p className="font-semibold text-sm">{yearlyReport.totalCompletions}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Time Invested</p>
                <p className="font-semibold text-sm">{formatDuration(yearlyReport.timeInvestedMinutes)}</p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Best Month</p>
                <p className="font-semibold text-sm">
                  {yearlyReport.bestMonth ? `${yearlyReport.bestMonth.month} (${yearlyReport.bestMonth.percentage}%)` : "—"}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-muted/40">
                <p className="text-muted-foreground">Goals Achieved</p>
                <p className="font-semibold text-sm">{yearlyReport.goalsAchieved}</p>
              </div>
            </div>
            <div className="text-xs space-y-1 text-muted-foreground">
              <p>Most consistent habit: <strong className="text-foreground">{yearlyReport.mostConsistentHabit?.habit.name || "—"}</strong></p>
              <p>Longest streak: <strong className="text-foreground">{yearlyReport.longestStreak} days</strong></p>
              {yearlyReport.mostImprovedHabit && (
                <p>Most improved: <strong className="text-foreground">{yearlyReport.mostImprovedHabit.name} (+{yearlyReport.mostImprovedHabit.delta}%)</strong></p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <HabitAnalyticsDialog
        analytics={selectedHabitAnalytics}
        onClose={() => setSelectedHabitAnalytics(null)}
      />
    </Layout>
  );
};
