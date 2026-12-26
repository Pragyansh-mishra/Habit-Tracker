import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COLOR_PALETTE } from "@/lib/colors";
import { SELECTABLE_ICON_NAMES } from "@/lib/icons";
import { useAppStore } from "@/lib/store";
import type { Habit, HabitReminder, ScheduleType, TrackingType } from "@/types";
import { toast } from "sonner";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface HabitFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingHabit?: Habit | null;
}

export const HabitFormDialog = ({ open, onOpenChange, editingHabit }: HabitFormDialogProps) => {
  const { state, todayKey, addHabit, updateHabit } = useAppStore();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [icon, setIcon] = useState("CheckCircle2");
  const [color, setColor] = useState(COLOR_PALETTE[0].value);
  const [trackingType, setTrackingType] = useState<TrackingType>("boolean");
  const [target, setTarget] = useState("1");
  const [weeklyTarget, setWeeklyTarget] = useState("");
  const [monthlyTarget, setMonthlyTarget] = useState("");
  const [unit, setUnit] = useState("");
  const [ratingMax, setRatingMax] = useState("5");
  const [allowExceedTarget, setAllowExceedTarget] = useState(false);
  const [scheduleType, setScheduleType] = useState<ScheduleType>("daily");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [daysPerWeek, setDaysPerWeek] = useState("3");
  const [monthlyDatesText, setMonthlyDatesText] = useState("1, 15");
  const [intervalDays, setIntervalDays] = useState("2");
  const [restDays, setRestDays] = useState<number[]>([]);
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState("");
  const [reminders, setReminders] = useState<HabitReminder[]>([]);
  const [newRemTime, setNewRemTime] = useState("09:00");

  useEffect(() => {
    if (!open) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setDescription(editingHabit.description || "");
      setCategoryId(editingHabit.categoryId || state.categories[0]?.id || "");
      setIcon(editingHabit.icon || "CheckCircle2");
      setColor(editingHabit.color || COLOR_PALETTE[0].value);
      setTrackingType(editingHabit.trackingType);
      setTarget(String(editingHabit.target || 1));
      setWeeklyTarget(editingHabit.weeklyTarget ? String(editingHabit.weeklyTarget) : "");
      setMonthlyTarget(editingHabit.monthlyTarget ? String(editingHabit.monthlyTarget) : "");
      setUnit(editingHabit.unit || "");
      setRatingMax(String(editingHabit.ratingMax || 5));
      setAllowExceedTarget(Boolean(editingHabit.allowExceedTarget));
      setScheduleType(editingHabit.schedule?.type || "daily");
      setWeekdays(editingHabit.schedule?.weekdays || [1, 2, 3, 4, 5]);
      setDaysPerWeek(String(editingHabit.schedule?.daysPerWeek || 3));
      setMonthlyDatesText((editingHabit.schedule?.monthlyDates || [1, 15]).join(", "));
      setIntervalDays(String(editingHabit.schedule?.intervalDays || 2));
      setRestDays(editingHabit.schedule?.restDays || []);
      setStartDate(editingHabit.startDate || todayKey);
      setEndDate(editingHabit.endDate || "");
      setReminders(editingHabit.reminders || []);
    } else {
      setName("");
      setDescription("");
      setCategoryId(state.preferences.habitDefaults.categoryId || state.categories[0]?.id || "");
      setIcon("CheckCircle2");
      setColor(COLOR_PALETTE[state.habits.length % COLOR_PALETTE.length].value);
      setTrackingType(state.preferences.habitDefaults.trackingType || "boolean");
      setTarget("1");
      setWeeklyTarget("");
      setMonthlyTarget("");
      setUnit("");
      setRatingMax("5");
      setAllowExceedTarget(false);
      setScheduleType(state.preferences.habitDefaults.scheduleType || "daily");
      setWeekdays([1, 2, 3, 4, 5]);
      setDaysPerWeek("3");
      setMonthlyDatesText("1, 15");
      setIntervalDays("2");
      setRestDays([]);
      setStartDate(todayKey);
      setEndDate("");
      setReminders([]);
    }
  }, [open, editingHabit, state.categories, state.habits.length, state.preferences.habitDefaults, todayKey]);

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("Habit name is required.");
      return;
    }
    const monthlyDates = monthlyDatesText
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 31);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      categoryId: categoryId || state.categories[0]?.id || "",
      icon,
      color,
      trackingType,
      target: Math.max(1, parseFloat(target) || 1),
      weeklyTarget: weeklyTarget ? Math.max(1, parseFloat(weeklyTarget) || 1) : undefined,
      monthlyTarget: monthlyTarget ? Math.max(1, parseFloat(monthlyTarget) || 1) : undefined,
      unit: unit.trim(),
      ratingMax: trackingType === "rating" ? Math.max(2, Math.min(10, parseInt(ratingMax, 10) || 5)) : undefined,
      allowExceedTarget,
      schedule: {
        type: scheduleType,
        weekdays: scheduleType === "weekdays" ? weekdays : undefined,
        daysPerWeek: scheduleType === "days_per_week" ? Math.max(1, Math.min(7, parseInt(daysPerWeek, 10) || 3)) : undefined,
        monthlyDates: scheduleType === "monthly_dates" ? monthlyDates : undefined,
        intervalDays: scheduleType === "interval" ? Math.max(1, parseInt(intervalDays, 10) || 2) : undefined,
        restDays,
      },
      startDate: startDate || todayKey,
      endDate: endDate || undefined,
      pausedRanges: editingHabit?.pausedRanges || [],
      reminders,
      status: editingHabit?.status || "active",
      linkedGoalIds: editingHabit?.linkedGoalIds || [],
    };

    if (editingHabit) {
      updateHabit(editingHabit.id, payload);
      toast.success("Habit updated (history preserved).");
    } else {
      addHabit(payload);
      toast.success("Habit created!");
    }
    onOpenChange(false);
  };

  const addReminder = () => {
    setReminders((prev) => [
      ...prev,
      { id: `rem-${Date.now()}`, time: newRemTime, weekdays: [0, 1, 2, 3, 4, 5, 6], enabled: true },
    ]);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display">
            {editingHabit ? "Edit Habit" : "Create New Habit"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-foreground">Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Morning Run, Deep Coding, Read Books"
                className="mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-foreground">Description</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional note or motivation..."
                rows={2}
                className="mt-1 text-xs resize-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground">Category</label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {state.categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground">Icon</label>
              <Select value={icon} onValueChange={setIcon}>
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SELECTABLE_ICON_NAMES.map((ic) => (
                    <SelectItem key={ic} value={ic}>{ic}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-foreground block mb-1.5">Colour</label>
            <div className="flex flex-wrap gap-1.5">
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    color === c.value ? "border-foreground scale-110" : "border-transparent"
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-3 space-y-3">
            <p className="text-xs font-semibold text-foreground">Tracking</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[11px] text-muted-foreground">Type</label>
                <Select value={trackingType} onValueChange={(v) => setTrackingType(v as TrackingType)}>
                  <SelectTrigger className="mt-1 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="boolean">Boolean</SelectItem>
                    <SelectItem value="numerical">Numerical</SelectItem>
                    <SelectItem value="duration">Duration (min)</SelectItem>
                    <SelectItem value="quantity">Quantity</SelectItem>
                    <SelectItem value="avoidance">Avoidance</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Daily target</label>
                <Input
                  type="number"
                  min={1}
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Unit</label>
                <Input
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="km, pages, min"
                  className="mt-1 h-9 text-xs"
                />
              </div>
              {trackingType === "rating" ? (
                <div>
                  <label className="text-[11px] text-muted-foreground">Scale max</label>
                  <Input
                    type="number"
                    min={2}
                    max={10}
                    value={ratingMax}
                    onChange={(e) => setRatingMax(e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-[11px] text-muted-foreground">Weekly (opt)</label>
                  <Input
                    type="number"
                    value={weeklyTarget}
                    onChange={(e) => setWeeklyTarget(e.target.value)}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 items-center">
              <div>
                <label className="text-[11px] text-muted-foreground">Monthly target (opt)</label>
                <Input
                  type="number"
                  value={monthlyTarget}
                  onChange={(e) => setMonthlyTarget(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div className="flex items-center justify-between gap-2 pt-4">
                <span className="text-xs text-muted-foreground">Exceed counts as extra</span>
                <Switch checked={allowExceedTarget} onCheckedChange={setAllowExceedTarget} />
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-3 space-y-3">
            <p className="text-xs font-semibold text-foreground">Schedule & Dates</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-muted-foreground">Frequency</label>
                <Select value={scheduleType} onValueChange={(v) => setScheduleType(v as ScheduleType)}>
                  <SelectTrigger className="mt-1 h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Every day</SelectItem>
                    <SelectItem value="weekdays">Selected weekdays</SelectItem>
                    <SelectItem value="days_per_week">Days per week</SelectItem>
                    <SelectItem value="monthly_dates">Specific dates/month</SelectItem>
                    <SelectItem value="interval">Every N days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">Start date</label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground">End date (opt)</label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            {scheduleType === "weekdays" && (
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((day, idx) => {
                  const active = weekdays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setWeekdays((prev) =>
                          active ? prev.filter((d) => d !== idx) : [...prev, idx]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border ${
                        active
                          ? "bg-primary/10 border-primary text-primary font-medium"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            )}

            {scheduleType === "days_per_week" && (
              <div className="flex items-center gap-2 text-xs">
                <span>Target</span>
                <Input
                  type="number"
                  min={1}
                  max={7}
                  value={daysPerWeek}
                  onChange={(e) => setDaysPerWeek(e.target.value)}
                  className="h-8 w-16 text-xs"
                />
                <span>days per week</span>
              </div>
            )}

            {scheduleType === "monthly_dates" && (
              <div>
                <label className="text-[11px] text-muted-foreground">Dates (1–31, comma-separated)</label>
                <Input
                  value={monthlyDatesText}
                  onChange={(e) => setMonthlyDatesText(e.target.value)}
                  placeholder="1, 10, 20"
                  className="mt-1 h-8 text-xs"
                />
              </div>
            )}

            {scheduleType === "interval" && (
              <div className="flex items-center gap-2 text-xs">
                <span>Every</span>
                <Input
                  type="number"
                  min={1}
                  value={intervalDays}
                  onChange={(e) => setIntervalDays(e.target.value)}
                  className="h-8 w-16 text-xs"
                />
                <span>days</span>
              </div>
            )}

            <div>
              <p className="text-[11px] text-muted-foreground mb-1">Rest days (never count as missed):</p>
              <div className="flex flex-wrap gap-1">
                {WEEKDAYS.map((day, idx) => {
                  const isRest = restDays.includes(idx);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setRestDays((prev) =>
                          isRest ? prev.filter((d) => d !== idx) : [...prev, idx]
                        )
                      }
                      className={`px-2 py-0.5 text-[11px] rounded border ${
                        isRest
                          ? "bg-muted border-foreground/30 text-foreground font-medium"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-3 space-y-2">
            <p className="text-xs font-semibold text-foreground">Reminders (optional)</p>
            <div className="flex gap-2">
              <Input
                type="time"
                value={newRemTime}
                onChange={(e) => setNewRemTime(e.target.value)}
                className="h-8 w-36 text-xs"
              />
              <Button type="button" variant="outline" size="sm" className="h-8" onClick={addReminder}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Reminder
              </Button>
            </div>
            {reminders.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-muted/40 text-xs"
              >
                <span>{r.time} · Daily</span>
                <button
                  type="button"
                  onClick={() => setReminders((prev) => prev.filter((x) => x.id !== r.id))}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              {editingHabit ? "Save Changes" : "Create Habit"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
