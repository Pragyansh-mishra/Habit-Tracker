import { useMemo } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAppStore } from "@/lib/store";
import { getDaySummary } from "@/lib/analytics";
import { addDays, formatReadableDate, parseDateKey } from "@/lib/schedule";

interface YearlyHeatmapProps {
  year: number;
  habitId?: string;
  categoryId?: string;
  onSelectDate?: (dateKey: string) => void;
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const YearlyHeatmap = ({ year, habitId, categoryId, onSelectDate }: YearlyHeatmapProps) => {
  const { state } = useAppStore();

  const { weeks, monthMarkers } = useMemo(() => {
    const jan1 = `${year}-01-01`;
    const dec31 = `${year}-12-31`;
    const startDow = parseDateKey(jan1).getDay();
    let cursor = addDays(jan1, -startDow);

    const weekCols: { dateKey: string; inYear: boolean; percentage: number; completed: number; scheduled: number }[][] = [];
    const markers: { weekIdx: number; label: string }[] = [];
    let lastMonth = -1;
    let wIdx = 0;

    while (cursor <= dec31 || weekCols.length === 0 || parseDateKey(cursor).getDay() !== 0) {
      const col: { dateKey: string; inYear: boolean; percentage: number; completed: number; scheduled: number }[] = [];
      for (let d = 0; d < 7; d++) {
        const dt = parseDateKey(cursor);
        const inYear = dt.getFullYear() === year;
        if (inYear && dt.getMonth() !== lastMonth && dt.getDate() <= 7) {
          markers.push({ weekIdx: wIdx, label: MONTH_LABELS[dt.getMonth()] });
          lastMonth = dt.getMonth();
        }
        const sum = inYear
          ? getDaySummary(state, cursor, {
              habitIds: habitId ? [habitId] : undefined,
              categoryId: categoryId || undefined,
              includeArchived: true,
            })
          : { percentage: 0, completed: 0, denominator: 0 };
        col.push({
          dateKey: cursor,
          inYear,
          percentage: sum.percentage,
          completed: sum.completed,
          scheduled: sum.denominator,
        });
        cursor = addDays(cursor, 1);
      }
      weekCols.push(col);
      wIdx++;
      if (wIdx > 54) break;
    }

    return { weeks: weekCols, monthMarkers: markers };
  }, [state, year, habitId, categoryId]);

  const cellClass = (pct: number, scheduled: number, inYear: boolean) => {
    if (!inYear) return "bg-transparent pointer-events-none";
    if (scheduled === 0 || pct === 0) return "bg-muted";
    if (pct < 35) return "bg-primary/25";
    if (pct < 65) return "bg-primary/50";
    if (pct < 100) return "bg-primary/75";
    return "bg-primary";
  };

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-block min-w-full">
        <div className="flex gap-[3px] mb-1.5 pl-6 text-[10px] text-muted-foreground relative h-4">
          {monthMarkers.map((m) => (
            <span
              key={`${m.label}-${m.weekIdx}`}
              className="absolute"
              style={{ left: `${24 + m.weekIdx * 15}px` }}
            >
              {m.label}
            </span>
          ))}
        </div>

        <div className="flex gap-[3px]">
          <div className="flex flex-col gap-[3px] pr-1 text-[10px] text-muted-foreground justify-between py-[1px] w-5 shrink-0">
            <span></span>
            <span>M</span>
            <span></span>
            <span>W</span>
            <span></span>
            <span>F</span>
            <span></span>
          </div>

          {weeks.map((col, wi) => (
            <div key={wi} className="flex flex-col gap-[3px]">
              {col.map((cell) =>
                cell.inYear ? (
                  <Tooltip key={cell.dateKey}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => onSelectDate?.(cell.dateKey)}
                        className={`w-3 h-3 rounded-[3px] transition-opacity hover:ring-1 hover:ring-foreground/40 ${cellClass(
                          cell.percentage,
                          cell.scheduled,
                          cell.inYear
                        )}`}
                      />
                    </TooltipTrigger>
                    <TooltipContent className="text-xs">
                      <p className="font-medium">{formatReadableDate(cell.dateKey)}</p>
                      <p className="text-muted-foreground">
                        {cell.scheduled === 0
                          ? "Rest / unscheduled"
                          : `${cell.completed}/${cell.scheduled} completed (${cell.percentage}%)`}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <div key={cell.dateKey} className="w-3 h-3" />
                )
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 mt-3 text-[11px] text-muted-foreground">
          <span>Less</span>
          <span className="w-3 h-3 rounded-[3px] bg-muted" />
          <span className="w-3 h-3 rounded-[3px] bg-primary/25" />
          <span className="w-3 h-3 rounded-[3px] bg-primary/50" />
          <span className="w-3 h-3 rounded-[3px] bg-primary/75" />
          <span className="w-3 h-3 rounded-[3px] bg-primary" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
