import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HabitIcon } from "./HabitIcon";
import type { HabitAnalytics } from "@/lib/analytics";
import { formatDuration } from "@/lib/schedule";

interface HabitAnalyticsDialogProps {
  analytics: HabitAnalytics | null;
  onClose: () => void;
}

export const HabitAnalyticsDialog = ({ analytics, onClose }: HabitAnalyticsDialogProps) => {
  if (!analytics) return null;
  const { habit } = analytics;
  const isQuant =
    habit.trackingType === "numerical" ||
    habit.trackingType === "duration" ||
    habit.trackingType === "quantity" ||
    habit.trackingType === "rating";

  const fmtVal = (v: number) =>
    habit.trackingType === "duration"
      ? formatDuration(v)
      : `${v}${habit.unit ? ` ${habit.unit}` : ""}`;

  return (
    <Dialog open={Boolean(analytics)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 font-display">
            <HabitIcon icon={habit.icon} color={habit.color} size="md" />
            <div>
              <p>{habit.name}</p>
              <p className="text-xs font-normal text-muted-foreground capitalize">
                {habit.trackingType} habit report
              </p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              { label: "Completion", value: `${analytics.percentage}%` },
              { label: "Completed", value: analytics.completedDays },
              { label: "Missed", value: analytics.missedDays },
              { label: "Skipped", value: analytics.skippedDays },
              { label: "Current Streak", value: `${analytics.currentStreak}d` },
              { label: "Longest Streak", value: `${analytics.longestStreak}d` },
              { label: "Target Hit Rate", value: `${analytics.targetAchievementRate}%` },
              { label: "Best Month", value: analytics.bestMonth ? `${analytics.bestMonth.label} (${analytics.bestMonth.percentage}%)` : "—" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-[11px] text-muted-foreground">{s.label}</p>
                <p className="font-display text-base font-semibold text-foreground mt-0.5 truncate">
                  {s.value}
                </p>
              </div>
            ))}
          </div>

          {isQuant && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Value Statistics
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Total Accumulated</p>
                  <p className="font-semibold text-sm mt-0.5">{fmtVal(analytics.totalValue)}</p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Average Value</p>
                  <p className="font-semibold text-sm mt-0.5">{fmtVal(analytics.averageValue)}</p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Highest</p>
                  <p className="font-semibold text-sm mt-0.5">{fmtVal(analytics.highestValue)}</p>
                </div>
                <div className="rounded-xl border border-border p-3">
                  <p className="text-[11px] text-muted-foreground">Lowest</p>
                  <p className="font-semibold text-sm mt-0.5">{fmtVal(analytics.lowestValue)}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Weekly Consistency (Last 6 Weeks)
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weeklyConsistency}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip />
                  <Bar dataKey="percentage" fill={habit.color || "hsl(var(--primary))"} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {analytics.monthlyConsistency.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Monthly Consistency
              </p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.monthlyConsistency}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
