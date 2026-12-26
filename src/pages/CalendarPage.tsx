import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { YearlyHeatmap } from "@/components/YearlyHeatmap";
import { DayDetailSheet } from "@/components/DayDetailSheet";
import { EntryInput } from "@/components/EntryInput";
import { HabitIcon } from "@/components/HabitIcon";
import { useAppStore } from "@/lib/store";
import { getDaySummary, getRangeStats } from "@/lib/analytics";
import {
  addDays,
  formatDateKey,
  formatEntryValue,
  formatReadableDate,
  getDateRange,
  getDaysInMonth,
  getWeekBounds,
  isHabitScheduledOnDate,
} from "@/lib/schedule";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

type ViewMode = "daily" | "weekly" | "monthly" | "yearly" | "custom";

export const CalendarPage = () => {
  const { state, todayKey, setHabitEntry, clearHabitEntry } = useAppStore();
  const now = new Date();
  const [view, setView] = useState<ViewMode>("monthly");
  const [month, setMonth] = useState(now.getMonth());
  const [year, setYear] = useState(now.getFullYear());
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [sheetDate, setSheetDate] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [habitFilter, setHabitFilter] = useState("all");
  const [customStart, setCustomStart] = useState(addDays(todayKey, -13));
  const [customEnd, setCustomEnd] = useState(todayKey);

  const filterOpts = useMemo(
    () => ({
      categoryId: categoryFilter !== "all" ? categoryFilter : undefined,
      habitIds: habitFilter !== "all" ? [habitFilter] : undefined,
      includeArchived: true,
    }),
    [categoryFilter, habitFilter]
  );

  const firstDayOffset = useMemo(() => {
    const firstDow = new Date(year, month, 1).getDay();
    return (firstDow - state.user.firstDayOfWeek + 7) % 7;
  }, [year, month, state.user.firstDayOfWeek]);

  const weekdayHeaders =
    state.user.firstDayOfWeek === 1
      ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
      : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const daysInMonth = getDaysInMonth(year, month);

  const heatColor = (pct: number, scheduled: number) => {
    if (scheduled === 0) return "bg-background text-muted-foreground";
    if (pct === 0) return "bg-muted/60 text-muted-foreground";
    if (pct < 50) return "bg-primary/15 text-foreground border-primary/20";
    if (pct < 100) return "bg-primary/35 text-foreground border-primary/30";
    return "bg-primary/80 text-primary-foreground border-primary";
  };

  const navigatePrev = () => {
    if (view === "daily") setSelectedDay((d) => addDays(d, -1));
    else if (view === "weekly") setSelectedDay((d) => addDays(d, -7));
    else if (view === "yearly") setYear((y) => y - 1);
    else {
      if (month === 0) {
        setMonth(11);
        setYear((y) => y - 1);
      } else setMonth((m) => m - 1);
    }
  };

  const navigateNext = () => {
    if (view === "daily") setSelectedDay((d) => addDays(d, 1));
    else if (view === "weekly") setSelectedDay((d) => addDays(d, 7));
    else if (view === "yearly") setYear((y) => y + 1);
    else {
      if (month === 11) {
        setMonth(0);
        setYear((y) => y + 1);
      } else setMonth((m) => m + 1);
    }
  };

  const weekBounds = getWeekBounds(selectedDay, state.user.firstDayOfWeek);
  const weekDates = getDateRange(weekBounds.start, weekBounds.end);

  const customRangeStats = useMemo(
    () =>
      getRangeStats(state, customStart, customEnd, {
        categoryId: filterOpts.categoryId,
        habitIds: filterOpts.habitIds,
      }),
    [state, customStart, customEnd, filterOpts]
  );

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Calendar
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Click any date to inspect or edit historical entries
          </p>
        </div>

        <div className="flex items-center bg-muted rounded-lg p-0.5 text-xs overflow-x-auto">
          {(["daily", "weekly", "monthly", "yearly", "custom"] as ViewMode[]).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-md capitalize font-medium whitespace-nowrap transition-colors ${
                view === v ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </header>

      {/* Filters & Navigation */}
      <div className="soft-card p-3 mb-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {view !== "custom" ? (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={navigatePrev}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-display text-sm font-semibold min-w-[140px] text-center">
              {view === "yearly"
                ? year
                : view === "daily"
                ? formatReadableDate(selectedDay, { month: "short", day: "numeric", year: "numeric" })
                : view === "weekly"
                ? `${weekBounds.start} – ${weekBounds.end}`
                : `${MONTH_NAMES[month]} ${year}`}
            </span>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={navigateNext}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setSelectedDay(todayKey);
                setMonth(now.getMonth());
                setYear(now.getFullYear());
              }}
            >
              Today
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            <Input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 w-36 text-xs"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 w-36 text-xs"
            />
          </div>
        )}

        <div className="flex items-center gap-2 flex-wrap">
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

          <Select value={habitFilter} onValueChange={setHabitFilter}>
            <SelectTrigger className="h-8 w-40 text-xs">
              <SelectValue placeholder="Habit" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All habits</SelectItem>
              {state.habits.map((h) => (
                <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Views */}
      {view === "monthly" && (
        <div className="soft-card p-4">
          <div className="grid grid-cols-7 gap-1.5 mb-2">
            {weekdayHeaders.map((w) => (
              <div key={w} className="text-center text-xs font-medium text-muted-foreground py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5 md:gap-2">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`pad-${i}`} className="aspect-square" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const dk = formatDateKey(new Date(year, month, day));
              const sum = getDaySummary(state, dk, filterOpts);
              const isToday = dk === todayKey;
              return (
                <button
                  key={dk}
                  type="button"
                  onClick={() => setSheetDate(dk)}
                  className={`aspect-square rounded-xl border p-1.5 md:p-2 flex flex-col justify-between text-left transition-all hover:ring-2 hover:ring-primary/40 ${heatColor(
                    sum.percentage,
                    sum.denominator
                  )} ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}`}
                >
                  <span className="text-xs font-semibold">{day}</span>
                  {sum.denominator > 0 && (
                    <div className="hidden sm:block">
                      <span className="text-[11px] font-medium block">{sum.percentage}%</span>
                      <span className="text-[10px] opacity-80">
                        {sum.completed}/{sum.denominator}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {view === "weekly" && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
          {weekDates.map((dk) => {
            const sum = getDaySummary(state, dk, filterOpts);
            const isToday = dk === todayKey;
            const habits = state.habits.filter((h) => {
              if (filterOpts.categoryId && h.categoryId !== filterOpts.categoryId) return false;
              if (filterOpts.habitIds && !filterOpts.habitIds.includes(h.id)) return false;
              return isHabitScheduledOnDate(h, dk, true);
            });
            return (
              <button
                key={dk}
                type="button"
                onClick={() => setSheetDate(dk)}
                className={`soft-card p-3 text-left hover:border-primary/40 transition-colors ${
                  isToday ? "ring-2 ring-primary/40" : ""
                }`}
              >
                <p className="text-xs font-semibold text-foreground">
                  {formatReadableDate(dk, { weekday: "short", day: "numeric" })}
                </p>
                <p className="text-lg font-display font-semibold text-primary mt-1">{sum.percentage}%</p>
                <p className="text-[11px] text-muted-foreground">
                  {sum.completed}/{sum.denominator} done
                </p>
                <div className="mt-2 space-y-1">
                  {habits.slice(0, 4).map((h) => {
                    const e = state.habitEntries[dk]?.[h.id];
                    return (
                      <div key={h.id} className="flex items-center gap-1.5 text-[11px]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{
                            backgroundColor: e?.status === "completed" ? h.color : "hsl(var(--muted-foreground) / 0.3)",
                          }}
                        />
                        <span className="truncate text-foreground/80">{h.name}</span>
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {view === "daily" && (
        <div className="soft-card p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold">{formatReadableDate(selectedDay)}</h2>
              <p className="text-xs text-muted-foreground">
                {getDaySummary(state, selectedDay, filterOpts).percentage}% completed
              </p>
            </div>
          </div>
          {state.habits
            .filter((h) => {
              if (filterOpts.categoryId && h.categoryId !== filterOpts.categoryId) return false;
              if (filterOpts.habitIds && !filterOpts.habitIds.includes(h.id)) return false;
              return isHabitScheduledOnDate(h, selectedDay, true);
            })
            .map((h) => {
              const entry = state.habitEntries[selectedDay]?.[h.id];
              return (
                <div key={h.id} className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <HabitIcon icon={h.icon} color={h.color} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{formatEntryValue(h, entry)}</p>
                    </div>
                  </div>
                  <EntryInput
                    habit={h}
                    entry={entry}
                    dateKey={selectedDay}
                    onSave={(status, val, notes) => setHabitEntry(selectedDay, h.id, status, val, notes)}
                    onClear={() => clearHabitEntry(selectedDay, h.id)}
                  />
                </div>
              );
            })}
        </div>
      )}

      {view === "yearly" && (
        <div className="space-y-5">
          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">
              {year} Contribution Heatmap
            </h2>
            <YearlyHeatmap
              year={year}
              habitId={habitFilter !== "all" ? habitFilter : undefined}
              categoryId={categoryFilter !== "all" ? categoryFilter : undefined}
              onSelectDate={(dk) => setSheetDate(dk)}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {MONTH_NAMES.map((mName, mIdx) => {
              const dim = getDaysInMonth(year, mIdx);
              const start = formatDateKey(new Date(year, mIdx, 1));
              const end = formatDateKey(new Date(year, mIdx, dim));
              const st = getRangeStats(state, start, end, {
                categoryId: filterOpts.categoryId,
                habitIds: filterOpts.habitIds,
              });
              return (
                <button
                  key={mName}
                  type="button"
                  onClick={() => {
                    setMonth(mIdx);
                    setView("monthly");
                  }}
                  className="soft-card p-3.5 text-left hover:border-primary/40 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{mName}</span>
                    <span className="text-xs font-semibold text-primary">{st.percentage}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${st.percentage}%` }} />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    {st.completed} completed · {st.activeDays} active days
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {view === "custom" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Range Score", value: `${customRangeStats.percentage}%` },
              { label: "Completions", value: customRangeStats.completed },
              { label: "Skipped", value: customRangeStats.skipped },
              { label: "Active Days", value: customRangeStats.activeDays },
            ].map((c) => (
              <div key={c.label} className="soft-card p-4">
                <p className="text-xs text-muted-foreground">{c.label}</p>
                <p className="font-display text-2xl font-semibold mt-1">{c.value}</p>
              </div>
            ))}
          </div>
          <div className="soft-card p-4">
            <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-10 gap-1.5">
              {customRangeStats.dailySeries.map((d) => (
                <button
                  key={d.dateKey}
                  type="button"
                  onClick={() => setSheetDate(d.dateKey)}
                  className={`rounded-lg border p-2 text-center ${heatColor(d.percentage, d.scheduled)}`}
                >
                  <p className="text-[10px]">{d.label}</p>
                  <p className="text-xs font-semibold">{d.percentage}%</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <DayDetailSheet dateKey={sheetDate} onClose={() => setSheetDate(null)} />
    </Layout>
  );
};
