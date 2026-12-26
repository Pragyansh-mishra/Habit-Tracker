import { useState } from "react";
import { CheckCircle2, Circle, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAppStore } from "@/lib/store";
import { getGoalEffectiveProgress } from "@/lib/analytics";
import type { Goal, GoalMilestone, GoalPriority, GoalStatus, GoalType } from "@/types";
import { toast } from "sonner";

export const Goals = () => {
  const { state, todayKey, addGoal, updateGoal, deleteGoal } = useAppStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Goal | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | GoalStatus>("active");

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<GoalType>("numerical");
  const [categoryId, setCategoryId] = useState("");
  const [target, setTarget] = useState("10");
  const [currentValue, setCurrentValue] = useState("0");
  const [unit, setUnit] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<GoalPriority>("medium");
  const [linkedHabitIds, setLinkedHabitIds] = useState<string[]>([]);
  const [contributionMode, setContributionMode] = useState<"none" | "count" | "sum">("none");
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [newMilestone, setNewMilestone] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setType("numerical");
    setCategoryId(state.categories[0]?.id || "");
    setTarget("10");
    setCurrentValue("0");
    setUnit("");
    setDeadline("");
    setPriority("medium");
    setLinkedHabitIds([]);
    setContributionMode("none");
    setMilestones([]);
    setDialogOpen(true);
  };

  const openEdit = (g: Goal) => {
    setEditing(g);
    setName(g.name);
    setDescription(g.description || "");
    setType(g.type);
    setCategoryId(g.categoryId);
    setTarget(String(g.target));
    setCurrentValue(String(g.currentValue));
    setUnit(g.unit || "");
    setDeadline(g.deadline || "");
    setPriority(g.priority);
    setLinkedHabitIds(g.linkedHabitIds || []);
    setContributionMode(g.habitContributionMode || "none");
    setMilestones(g.milestones || []);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("Goal name is required.");
      return;
    }
    const payload = {
      name: name.trim(),
      description: description.trim(),
      type,
      categoryId: categoryId || state.categories[0]?.id || "",
      target: Math.max(1, parseFloat(target) || 1),
      currentValue: Math.max(0, parseFloat(currentValue) || 0),
      unit: unit.trim(),
      deadline: deadline || undefined,
      priority,
      status: editing?.status || ("active" as GoalStatus),
      milestones,
      linkedHabitIds,
      habitContributionMode: contributionMode,
      countHabitsFromDate: editing?.countHabitsFromDate || todayKey,
    };
    if (editing) {
      updateGoal(editing.id, payload);
      toast.success("Goal updated");
    } else {
      addGoal(payload);
      toast.success("Goal created");
    }
    setDialogOpen(false);
  };

  const toggleMilestone = (goal: Goal, msId: string) => {
    const nextMs = goal.milestones.map((m) =>
      m.id === msId
        ? { ...m, completed: !m.completed, completedAt: !m.completed ? new Date().toISOString() : undefined }
        : m
    );
    updateGoal(goal.id, { milestones: nextMs });
  };

  const filtered = state.goals.filter((g) => statusFilter === "all" || g.status === statusFilter);

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Goals & Milestones
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track long-term targets manually or link habits without double-counting
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1.5" /> New Goal
        </Button>
      </header>

      <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5 text-xs w-fit mb-5">
        {(["active", "completed", "paused", "all"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3 py-1 rounded-md capitalize font-medium transition-colors ${
              statusFilter === tab ? "bg-card text-foreground shadow-soft" : "text-muted-foreground"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="soft-card p-10 text-center">
          <Target className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground mb-3">
            No goals here yet. Set a meaningful milestone to work toward.
          </p>
          <Button variant="outline" size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1.5" /> Create Goal
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((goal) => {
            const cat = state.categories.find((c) => c.id === goal.categoryId);
            const eff = getGoalEffectiveProgress(state, goal);
            const pct = goal.target > 0 ? Math.min(100, Math.round((eff / goal.target) * 100)) : 0;
            const isComplete = goal.status === "completed" || pct >= 100;

            return (
              <div key={goal.id} className="soft-card p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-base font-semibold text-foreground">{goal.name}</h3>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground capitalize">
                        {goal.priority}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {cat?.name || "General"} · {goal.type}
                      {goal.deadline ? ` · Due ${goal.deadline}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(goal)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(goal)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {goal.description && (
                  <p className="text-xs text-muted-foreground">{goal.description}</p>
                )}

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-foreground">
                      {eff.toLocaleString()} / {goal.target.toLocaleString()} {goal.unit}
                    </span>
                    <span className="font-semibold text-primary">{pct}%</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {goal.milestones.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-border">
                    <p className="text-[11px] font-medium text-muted-foreground">Milestones</p>
                    {goal.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMilestone(goal, m.id)}
                        className="flex items-center gap-2 text-xs text-left w-full hover:text-primary transition-colors"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                        <span className={m.completed ? "line-through text-muted-foreground" : "text-foreground"}>
                          {m.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() =>
                        updateGoal(goal.id, { currentValue: Math.max(0, goal.currentValue + 1) })
                      }
                    >
                      +1
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() =>
                        updateGoal(goal.id, { currentValue: Math.max(0, goal.currentValue + 5) })
                      }
                    >
                      +5
                    </Button>
                  </div>
                  {!isComplete ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        updateGoal(goal.id, { status: "completed", completedAt: new Date().toISOString() });
                        toast.success("Goal marked completed!");
                      }}
                    >
                      Mark Complete
                    </Button>
                  ) : (
                    <span className="text-xs font-medium text-primary">Completed</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Goal Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{editing ? "Edit Goal" : "Create Goal"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            <div>
              <label className="text-xs font-medium">Name *</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Solve 300 problems" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Description</label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="mt-1 text-xs resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium">Type</label>
                <Select value={type} onValueChange={(v) => setType(v as GoalType)}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="numerical">Numerical</SelectItem>
                    <SelectItem value="financial">Financial</SelectItem>
                    <SelectItem value="duration">Duration</SelectItem>
                    <SelectItem value="milestone">Milestone-based</SelectItem>
                    <SelectItem value="percentage">Percentage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Category</label>
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {state.categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Target</label>
                <Input type="number" value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <label className="text-xs font-medium">Manual Current Value</label>
                <Input type="number" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <label className="text-xs font-medium">Unit</label>
                <Input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="books, km, hrs..." className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <label className="text-xs font-medium">Deadline</label>
                <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-medium">Priority</label>
                <Select value={priority} onValueChange={(v) => setPriority(v as GoalPriority)}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="border-t border-border pt-3 space-y-2">
              <label className="text-xs font-semibold">Link Habits (optional)</label>
              <Select value={contributionMode} onValueChange={(v) => setContributionMode(v as "none" | "count" | "sum")}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Manual updates only (no habit linking)</SelectItem>
                  <SelectItem value="count">Count completed entries (+1 per day)</SelectItem>
                  <SelectItem value="sum">Sum logged entry values</SelectItem>
                </SelectContent>
              </Select>
              {contributionMode !== "none" && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {state.habits.filter((h) => h.status !== "archived").map((h) => {
                    const selected = linkedHabitIds.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setLinkedHabitIds((prev) =>
                            selected ? prev.filter((id) => id !== h.id) : [...prev, h.id]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-xs border ${
                          selected ? "bg-primary/10 border-primary text-primary" : "border-border text-muted-foreground"
                        }`}
                      >
                        {h.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-border pt-3 space-y-2">
              <label className="text-xs font-semibold">Milestones</label>
              <div className="flex gap-2">
                <Input
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  placeholder="Add milestone..."
                  className="h-8 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newMilestone.trim()) {
                      setMilestones((prev) => [
                        ...prev,
                        { id: `ms-${Date.now()}`, title: newMilestone.trim(), completed: false },
                      ]);
                      setNewMilestone("");
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() => {
                    if (!newMilestone.trim()) return;
                    setMilestones((prev) => [
                      ...prev,
                      { id: `ms-${Date.now()}`, title: newMilestone.trim(), completed: false },
                    ]);
                    setNewMilestone("");
                  }}
                >
                  Add
                </Button>
              </div>
              {milestones.map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs bg-muted/40 rounded-lg px-2.5 py-1.5">
                  <span>{m.title}</span>
                  <button
                    type="button"
                    onClick={() => setMilestones((prev) => prev.filter((x) => x.id !== m.id))}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button onClick={handleSave}>{editing ? "Save Changes" : "Create Goal"}</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete goal "${deleteTarget?.name}"?`}
        description="This action permanently removes the goal and its milestones."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) deleteGoal(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </Layout>
  );
};
