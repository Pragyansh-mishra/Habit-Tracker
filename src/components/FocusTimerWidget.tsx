import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer, Trash2, CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";

interface FocusTimerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FocusTimerDialog = ({ open, onOpenChange }: FocusTimerDialogProps) => {
  const { state, todayKey, logFocusSession, deleteFocusSession } = useAppStore();
  const [focusMins, setFocusMins] = useState(25);
  const [breakMins, setBreakMins] = useState(5);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [linkedHabitId, setLinkedHabitId] = useState<string>("none");

  const activeHabits = state.habits.filter((h) => h.status === "active");

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === "focus") {
            logFocusSession({
              habitId: linkedHabitId !== "none" ? linkedHabitId : undefined,
              durationMinutes: focusMins,
              breakMinutes: breakMins,
              type: "focus",
              dateKey: todayKey,
            });
            toast.success(`Focus session complete! (+${focusMins} min logged)`);
            setMode("break");
            return breakMins * 60;
          } else {
            toast.info("Break finished — ready to focus again?");
            setMode("focus");
            return focusMins * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, focusMins, breakMins, linkedHabitId, logFocusSession, todayKey]);

  const applyDurations = (nextFocus: number, nextBreak: number) => {
    const f = Math.max(1, Math.min(180, nextFocus));
    const b = Math.max(1, Math.min(60, nextBreak));
    setFocusMins(f);
    setBreakMins(b);
    if (!running) {
      setSecondsLeft(mode === "focus" ? f * 60 : b * 60);
    }
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(mode === "focus" ? focusMins * 60 : breakMins * 60);
  };

  const switchMode = (next: "focus" | "break") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === "focus" ? focusMins * 60 : breakMins * 60);
  };

  const logManually = () => {
    logFocusSession({
      habitId: linkedHabitId !== "none" ? linkedHabitId : undefined,
      durationMinutes: focusMins,
      breakMinutes: breakMins,
      type: "focus",
      dateKey: todayKey,
      notes: "Completed early",
    });
    toast.success(`Logged ${focusMins} min focus session`);
    reset();
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const totalFocusedToday = state.focusSessions
    .filter((f) => f.type === "focus" && f.dateKey === todayKey)
    .reduce((s, f) => s + f.durationMinutes, 0);
  const totalFocusedAll = state.focusSessions
    .filter((f) => f.type === "focus")
    .reduce((s, f) => s + f.durationMinutes, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Timer className="w-5 h-5 text-primary" />
            Focus Timer
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-1 p-1 bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => switchMode("focus")}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                mode === "focus" ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"
              }`}
            >
              Focus
            </button>
            <button
              type="button"
              onClick={() => switchMode("break")}
              className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${
                mode === "break" ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"
              }`}
            >
              Break
            </button>
          </div>

          <div className="text-center py-4 bg-muted/40 rounded-xl border border-border">
            <p className="font-display text-5xl font-semibold tracking-tight text-foreground tabular-nums">
              {mm}:{ss}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {mode === "focus" ? "Deep work session" : "Rest & recharge"}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2">
            <Button onClick={() => setRunning((r) => !r)} className="px-6">
              {running ? <Pause className="w-4 h-4 mr-1.5" /> : <Play className="w-4 h-4 mr-1.5" />}
              {running ? "Pause" : "Start"}
            </Button>
            <Button variant="outline" size="icon" onClick={reset} title="Reset">
              <RotateCcw className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={logManually} title="Complete & log now">
              <CheckCircle2 className="w-4 h-4 mr-1" />
              Log Now
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-xs text-muted-foreground">Focus (min)</label>
              <Input
                type="number"
                min={1}
                max={180}
                value={focusMins}
                onChange={(e) => applyDurations(parseInt(e.target.value || "25", 10), breakMins)}
                className="h-9 mt-1"
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Break (min)</label>
              <Input
                type="number"
                min={1}
                max={60}
                value={breakMins}
                onChange={(e) => applyDurations(focusMins, parseInt(e.target.value || "5", 10))}
                className="h-9 mt-1"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground">Link to habit (optional)</label>
            <Select value={linkedHabitId} onValueChange={setLinkedHabitId}>
              <SelectTrigger className="h-9 mt-1">
                <SelectValue placeholder="None" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {activeHabits.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-border pt-3">
            <span>Today: <strong className="text-foreground">{totalFocusedToday} min</strong></span>
            <span>All time: <strong className="text-foreground">{totalFocusedAll} min</strong></span>
          </div>

          {state.focusSessions.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              <p className="text-xs font-medium text-muted-foreground">Recent Sessions</p>
              {state.focusSessions.slice(0, 6).map((s) => {
                const habit = state.habits.find((h) => h.id === s.habitId);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs bg-muted/40 rounded-lg px-3 py-1.5"
                  >
                    <span className="truncate">
                      {s.durationMinutes}m · {habit?.name || "General focus"} · {s.dateKey}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteFocusSession(s.id)}
                      className="text-muted-foreground hover:text-destructive ml-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
