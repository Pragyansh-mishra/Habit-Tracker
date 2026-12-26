import { useMemo, useState } from "react";
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Copy,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HabitIcon } from "@/components/HabitIcon";
import { HabitFormDialog } from "@/components/HabitFormDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAppStore } from "@/lib/store";
import { calculateHabitStreaks } from "@/lib/analytics";
import { describeSchedule, formatTargetLabel } from "@/lib/schedule";
import type { Habit } from "@/types";
import { toast } from "sonner";

export const Habits = () => {
  const {
    state,
    todayKey,
    archiveHabit,
    restoreHabit,
    pauseHabit,
    duplicateHabit,
    deleteHabitPermanently,
    reorderHabits,
  } = useAppStore();

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<"active" | "paused" | "archived" | "all">("active");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  const sortedHabits = useMemo(
    () => [...state.habits].sort((a, b) => a.order - b.order),
    [state.habits]
  );

  const filtered = useMemo(() => {
    return sortedHabits.filter((h) => {
      if (statusTab !== "all" && h.status !== statusTab) return false;
      if (categoryFilter !== "all" && h.categoryId !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!h.name.toLowerCase().includes(q) && !(h.description || "").toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [sortedHabits, statusTab, categoryFilter, search]);

  const move = (id: string, dir: -1 | 1) => {
    const ids = sortedHabits.map((h) => h.id);
    const idx = ids.indexOf(id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= ids.length) return;
    const [item] = ids.splice(idx, 1);
    ids.splice(target, 0, item);
    reorderHabits(ids);
  };

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Habits
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {state.habits.filter((h) => h.status === "active").length} active ·{" "}
            {state.habits.filter((h) => h.status === "paused").length} paused ·{" "}
            {state.habits.filter((h) => h.status === "archived").length} archived
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingHabit(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="w-4 h-4 mr-1.5" />
          New Habit
        </Button>
      </header>

      {/* Filters */}
      <div className="soft-card p-3 mb-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search habits..."
            className="pl-9 h-9"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-muted rounded-lg p-0.5 text-xs">
            {(["active", "paused", "archived", "all"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusTab(tab)}
                className={`px-3 py-1 rounded-md capitalize font-medium transition-colors ${
                  statusTab === tab
                    ? "bg-card text-foreground shadow-soft"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-9 w-40 text-xs">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {state.categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Habit List */}
      {filtered.length === 0 ? (
        <div className="soft-card p-10 text-center">
          <p className="text-sm text-muted-foreground mb-3">
            No habits found in this view.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setEditingHabit(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="w-4 h-4 mr-1.5" /> Add Habit
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((h) => {
            const cat = state.categories.find((c) => c.id === h.categoryId);
            const streaks = calculateHabitStreaks(h, state.habitEntries, todayKey);
            return (
              <div
                key={h.id}
                className="soft-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <HabitIcon icon={h.icon} color={h.color} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-sm text-foreground">{h.name}</h3>
                      {h.status !== "active" && (
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                          {h.status}
                        </span>
                      )}
                    </div>
                    {h.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{h.description}</p>
                    )}
                    <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground mt-1 flex-wrap">
                      <span>{cat?.name || "General"}</span>
                      <span>· {h.trackingType}</span>
                      <span>· {formatTargetLabel(h)}</span>
                      <span>· {describeSchedule(h)}</span>
                      <span>· Streak: {streaks.currentStreak}d (best {streaks.longestStreak}d)</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0 flex-wrap">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(h.id, -1)} title="Move up">
                    <ChevronUp className="w-4 h-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => move(h.id, 1)} title="Move down">
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setEditingHabit(h);
                      setDialogOpen(true);
                    }}
                    title="Edit"
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      duplicateHabit(h.id);
                      toast.success("Habit duplicated");
                    }}
                    title="Duplicate"
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                  {h.status !== "archived" ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          pauseHabit(h.id);
                          toast.success(h.status === "paused" ? "Habit resumed" : "Habit paused");
                        }}
                        title={h.status === "paused" ? "Resume" : "Pause"}
                      >
                        {h.status === "paused" ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          archiveHabit(h.id);
                          toast.success("Habit archived (history preserved)");
                        }}
                        title="Archive"
                      >
                        <Archive className="w-4 h-4" />
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => {
                        restoreHabit(h.id);
                        toast.success("Habit restored");
                      }}
                      title="Restore"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteTarget(h)}
                    title="Delete permanently"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <HabitFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingHabit={editingHabit}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="Tip: Archive instead if you want to hide this habit while keeping past analytics intact. Permanent deletion removes it from your habit list (existing logs can be kept)."
        confirmLabel="Delete Habit"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            deleteHabitPermanently(deleteTarget.id, false);
            toast.success("Habit deleted");
          }
          setDeleteTarget(null);
        }}
      />
    </Layout>
  );
};
