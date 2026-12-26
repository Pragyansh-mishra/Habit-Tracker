import { useState } from "react";
import { Check, Minus, ShieldCheck, Star, X } from "lucide-react";
import type { EntryStatus, Habit, HabitEntry } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { formatDuration, formatTargetLabel } from "@/lib/schedule";

interface EntryInputProps {
  habit: Habit;
  entry?: HabitEntry;
  dateKey: string;
  onSave: (status: EntryStatus, value: number, notes?: string) => void;
  onClear?: () => void;
  compact?: boolean;
}

export const EntryInput = ({ habit, entry, onSave, onClear, compact = false }: EntryInputProps) => {
  const [open, setOpen] = useState(false);
  const [numVal, setNumVal] = useState<string>(String(entry?.value ?? habit.target ?? 1));
  const [hours, setHours] = useState<string>(String(Math.floor((entry?.value ?? habit.target ?? 30) / 60)));
  const [mins, setMins] = useState<string>(String((entry?.value ?? habit.target ?? 30) % 60));
  const [notes, setNotes] = useState<string>(entry?.notes || "");
  const [rating, setRating] = useState<number>(entry?.value || habit.target || 4);

  const isCompleted = entry?.status === "completed";
  const isSkipped = entry?.status === "skipped";
  const isMissed = entry?.status === "missed";

  const openEditor = () => {
    setNumVal(String(entry?.value ?? habit.target ?? 1));
    const curMins = entry?.value ?? habit.target ?? 30;
    setHours(String(Math.floor(curMins / 60)));
    setMins(String(curMins % 60));
    setRating(entry?.value || habit.target || 4);
    setNotes(entry?.notes || "");
    setOpen(true);
  };

  const handleQuickBooleanToggle = () => {
    if (isCompleted) {
      if (onClear) onClear();
      else onSave("missed", 0, entry?.notes);
    } else {
      onSave("completed", 1, entry?.notes);
    }
  };

  const handleSavePopover = (status: EntryStatus) => {
    if (status !== "completed") {
      onSave(status, 0, notes.trim() || undefined);
      setOpen(false);
      return;
    }

    if (habit.trackingType === "duration") {
      const totalMins = Math.max(0, (parseInt(hours || "0", 10) || 0) * 60 + (parseInt(mins || "0", 10) || 0));
      onSave("completed", totalMins, notes.trim() || undefined);
    } else if (habit.trackingType === "rating") {
      onSave("completed", rating, notes.trim() || undefined);
    } else if (habit.trackingType === "numerical" || habit.trackingType === "quantity") {
      const v = parseFloat(numVal || "0");
      onSave("completed", Number.isFinite(v) ? v : 0, notes.trim() || undefined);
    } else {
      onSave("completed", 1, notes.trim() || undefined);
    }
    setOpen(false);
  };

  const statusPill = () => {
    if (isSkipped) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-md bg-muted text-muted-foreground">
          <Minus className="w-3 h-3" /> Skipped
        </span>
      );
    }
    if (isMissed) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-md bg-destructive/10 text-destructive">
          <X className="w-3 h-3" /> Missed
        </span>
      );
    }
    if (isCompleted) {
      let label = "Done";
      if (habit.trackingType === "avoidance") label = "Avoided";
      if (habit.trackingType === "duration") label = formatDuration(entry.value || 0);
      if (habit.trackingType === "rating") label = `${entry.value}/${habit.ratingMax || 5}`;
      if (habit.trackingType === "numerical" || habit.trackingType === "quantity") {
        label = `${entry.value}${habit.unit ? ` ${habit.unit}` : ""}`;
      }
      return (
        <span
          className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md border"
          style={{
            borderColor: habit.color,
            color: habit.color,
            backgroundColor: `${habit.color}14`,
          }}
        >
          {habit.trackingType === "avoidance" ? (
            <ShieldCheck className="w-3 h-3" />
          ) : (
            <Check className="w-3 h-3" />
          )}
          {label}
        </span>
      );
    }
    return null;
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {!compact && statusPill()}

      {(habit.trackingType === "boolean" || habit.trackingType === "avoidance") && (
        <button
          type="button"
          onClick={handleQuickBooleanToggle}
          title={isCompleted ? "Mark pending" : habit.trackingType === "avoidance" ? "Mark avoided" : "Mark completed"}
          className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors ${
            isCompleted
              ? "text-white border-transparent"
              : "border-border bg-background hover:bg-muted text-muted-foreground"
          }`}
          style={isCompleted ? { backgroundColor: habit.color } : undefined}
        >
          {habit.trackingType === "avoidance" ? (
            <ShieldCheck className="w-4 h-4" />
          ) : (
            <Check className="w-4 h-4" />
          )}
        </button>
      )}

      <Popover open={open} onOpenChange={(v) => (v ? openEditor() : setOpen(false))}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5 text-xs font-medium"
          >
            {habit.trackingType === "boolean" || habit.trackingType === "avoidance"
              ? "Log"
              : isCompleted
              ? "Edit"
              : "Track"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 p-4 space-y-3" align="end">
          <div>
            <p className="font-medium text-sm text-foreground">{habit.name}</p>
            <p className="text-xs text-muted-foreground">Target: {formatTargetLabel(habit)}</p>
          </div>

          {(habit.trackingType === "numerical" || habit.trackingType === "quantity") && (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                step="any"
                value={numVal}
                onChange={(e) => setNumVal(e.target.value)}
                className="h-9"
              />
              {habit.unit && (
                <span className="text-xs text-muted-foreground shrink-0">{habit.unit}</span>
              )}
            </div>
          )}

          {habit.trackingType === "duration" && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-muted-foreground">Hours</label>
                <Input
                  type="number"
                  min={0}
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="h-9 mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Minutes</label>
                <Input
                  type="number"
                  min={0}
                  max={59}
                  value={mins}
                  onChange={(e) => setMins(e.target.value)}
                  className="h-9 mt-1"
                />
              </div>
            </div>
          )}

          {habit.trackingType === "rating" && (
            <div className="flex items-center gap-1 flex-wrap">
              {Array.from({ length: habit.ratingMax || 5 }, (_, i) => i + 1).map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRating(val)}
                  className={`w-8 h-8 rounded-md border flex items-center justify-center text-xs font-medium transition-colors ${
                    rating >= val
                      ? "bg-primary/15 border-primary text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {(habit.ratingMax || 5) <= 5 ? <Star className="w-3.5 h-3.5 fill-current" /> : val}
                </button>
              ))}
              <span className="text-xs text-muted-foreground ml-1">
                {rating}/{habit.ratingMax || 5}
              </span>
            </div>
          )}

          <div>
            <label className="text-xs text-muted-foreground">Notes (optional)</label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add a quick note..."
              rows={2}
              className="mt-1 text-xs resize-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1">
            <Button size="sm" onClick={() => handleSavePopover("completed")} className="text-xs h-8">
              Done
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSavePopover("skipped")}
              className="text-xs h-8"
            >
              Skip
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleSavePopover("missed")}
              className="text-xs h-8 text-destructive border-destructive/30 hover:bg-destructive/10"
            >
              Miss
            </Button>
          </div>
          {entry && onClear && (
            <button
              type="button"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
              className="w-full text-center text-xs text-muted-foreground hover:text-foreground pt-1"
            >
              Clear entry
            </button>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
};
