import { BookOpen } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useAppStore } from "@/lib/store";
import { getDaySummary } from "@/lib/analytics";
import { formatEntryValue, formatReadableDate, isHabitScheduledOnDate } from "@/lib/schedule";
import { HabitIcon } from "./HabitIcon";
import { EntryInput } from "./EntryInput";

interface DayDetailSheetProps {
  dateKey: string | null;
  onClose: () => void;
}

export const DayDetailSheet = ({ dateKey, onClose }: DayDetailSheetProps) => {
  const { state, setHabitEntry, clearHabitEntry } = useAppStore();

  if (!dateKey) return null;

  const summary = getDaySummary(state, dateKey, { includeArchived: true });
  const scheduledHabits = state.habits.filter((h) => isHabitScheduledOnDate(h, dateKey, true));
  const dayEntries = state.habitEntries[dateKey] || {};
  const journalEntries = state.journalEntries.filter((j) => j.dateKey === dateKey);

  return (
    <Sheet open={Boolean(dateKey)} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="text-left pb-4 border-b border-border">
          <SheetTitle className="font-display">{formatReadableDate(dateKey)}</SheetTitle>
          <div className="flex items-center gap-3 text-xs text-muted-foreground pt-1 flex-wrap">
            <span className="font-semibold text-primary">{summary.percentage}% score</span>
            <span>{summary.completed} completed</span>
            <span>{summary.missed} missed</span>
            <span>{summary.skipped} skipped</span>
          </div>
        </SheetHeader>

        <div className="py-4 space-y-5">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5">
              Scheduled Habits ({scheduledHabits.length})
            </p>
            {scheduledHabits.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
                No habits scheduled (rest day).
              </p>
            ) : (
              <div className="space-y-2">
                {scheduledHabits.map((h) => {
                  const entry = dayEntries[h.id];
                  const cat = state.categories.find((c) => c.id === h.categoryId);
                  return (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl border border-border bg-background space-y-2"
                    >
                      <div className="flex items-center gap-2.5 justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <HabitIcon icon={h.icon} color={h.color} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{h.name}</p>
                            <p className="text-[11px] text-muted-foreground">
                              {cat?.name || "General"} · {formatEntryValue(h, entry)}
                            </p>
                          </div>
                        </div>
                        <EntryInput
                          habit={h}
                          entry={entry}
                          dateKey={dateKey}
                          compact
                          onSave={(status, val, notes) => setHabitEntry(dateKey, h.id, status, val, notes)}
                          onClear={() => clearHabitEntry(dateKey, h.id)}
                        />
                      </div>
                      {entry?.notes && (
                        <p className="text-xs text-muted-foreground bg-muted/50 px-2.5 py-1.5 rounded-md">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {journalEntries.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Journal Entries ({journalEntries.length})
              </p>
              <div className="space-y-2">
                {journalEntries.map((j) => (
                  <div key={j.id} className="p-3 rounded-xl border border-border bg-muted/30">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">{j.title || "Untitled Entry"}</p>
                      <span className="text-[11px] capitalize text-muted-foreground">{j.mood}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{j.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
