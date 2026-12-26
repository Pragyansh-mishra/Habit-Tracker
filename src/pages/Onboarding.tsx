import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CATEGORY_TEMPLATES,
  COMMON_TIMEZONES,
  CURRENCY_OPTIONS,
  DEFAULT_DASHBOARD_WIDGETS,
  HABIT_TEMPLATES,
  INTEREST_OPTIONS,
  LANGUAGE_OPTIONS,
  PURPOSE_OPTIONS,
  createDefaultDashboardLayout,
  getLocalTimezone,
} from "@/lib/defaults";
import { COLOR_PALETTE } from "@/lib/colors";
import { SELECTABLE_ICON_NAMES } from "@/lib/icons";
import { HabitIcon } from "@/components/HabitIcon";
import { clearOnboardingDraft, loadOnboardingDraft, saveOnboardingDraft } from "@/lib/storage";
import { useAppStore } from "@/lib/store";
import { describeSchedule, formatTargetLabel } from "@/lib/schedule";
import type {
  Category,
  DashboardWidgetConfig,
  Goal,
  GoalPriority,
  GoalType,
  Habit,
  ScheduleType,
  ThemeMode,
  TrackingType,
} from "@/types";
import { toast } from "sonner";

const STEP_TITLES = [
  "Profile",
  "Categories",
  "Habits",
  "Tracking",
  "Scheduling",
  "Goals",
  "Dashboard",
  "Review",
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface DraftState {
  step: number;
  name: string;
  purpose: string;
  language: string;
  timezone: string;
  firstDayOfWeek: 0 | 1;
  wakeUpTime: string;
  sleepTime: string;
  interests: string[];
  customInterest: string;
  categories: Category[];
  habits: Habit[];
  goals: Goal[];
  dashboardLayout: DashboardWidgetConfig[];
  theme: ThemeMode;
  currency: string;
}

export const Onboarding = () => {
  const { state, users, todayKey, completeOnboarding, switchUser } = useAppStore();
  const isReturningRestart = state.habits.length > 0 || state.goals.length > 0 || state.user.name.trim().length > 0;

  const buildInitial = (): DraftState => {
    const saved = loadOnboardingDraft<DraftState>(state.userId);
    if (saved && typeof saved.step === "number") return saved;
    const now = new Date().toISOString();
    return {
      step: 0,
      name: state.user.name || "",
      purpose: state.user.purpose || "",
      language: state.user.language || "en",
      timezone: state.user.timezone || getLocalTimezone(),
      firstDayOfWeek: state.user.firstDayOfWeek ?? 1,
      wakeUpTime: state.user.wakeUpTime || "",
      sleepTime: state.user.sleepTime || "",
      interests: state.user.interests || [],
      customInterest: state.user.customInterest || "",
      categories:
        state.categories.length > 0
          ? state.categories
          : CATEGORY_TEMPLATES.map((c) => ({ ...c, userId: state.userId, createdAt: now })),
      habits: state.habits.filter((h) => h.status !== "archived"),
      goals: state.goals.filter((g) => g.status !== "archived"),
      dashboardLayout:
        state.dashboardLayout.length > 0 ? state.dashboardLayout : createDefaultDashboardLayout(),
      theme: state.preferences.theme || "light",
      currency: state.preferences.currency || "INR",
    };
  };

  const [draft, setDraft] = useState<DraftState>(buildInitial);
  const [launched, setLaunched] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Local editors inside steps
  const [newCatName, setNewCatName] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("Sparkles");
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0].value);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [reminderDrafts, setReminderDrafts] = useState<Record<string, string>>({});

  const [habitForm, setHabitForm] = useState({
    name: "",
    description: "",
    categoryId: draft.categories[0]?.id || "cat-personal",
    icon: "CheckCircle2",
    color: COLOR_PALETTE[0].value,
    trackingType: "boolean" as TrackingType,
    target: 1,
    unit: "",
    startDate: todayKey,
    endDate: "",
    reminderTime: "",
  });

  const [goalForm, setGoalForm] = useState({
    name: "",
    description: "",
    type: "numerical" as GoalType,
    target: 10,
    currentValue: 0,
    unit: "",
    deadline: "",
    priority: "medium" as GoalPriority,
    categoryId: draft.categories[0]?.id || "cat-personal",
    milestoneText: "",
  });

  // Reset draft whenever active userId changes (strict multi-user isolation)
  useEffect(() => {
    setDraft(buildInitial());
    setLaunched(false);
    setShowPreview(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.userId]);

  // Persist unfinished draft scoped ONLY to the current userId
  useEffect(() => {
    if (!launched) {
      saveOnboardingDraft(state.userId, draft);
    }
  }, [draft, state.userId, launched]);

  const updateDraft = (patch: Partial<DraftState>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const toggleInterest = (interest: string) => {
    updateDraft({
      interests: draft.interests.includes(interest)
        ? draft.interests.filter((i) => i !== interest)
        : [...draft.interests, interest],
    });
  };

  const handleAddCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const cat: Category = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: state.userId,
      name,
      icon: newCatIcon,
      color: newCatColor,
      order: draft.categories.length,
      createdAt: new Date().toISOString(),
    };
    updateDraft({ categories: [...draft.categories, cat] });
    setNewCatName("");
  };

  const moveCategory = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.categories.length) return;
    const next = [...draft.categories];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateDraft({ categories: next.map((c, i) => ({ ...c, order: i })) });
  };

  const addHabitFromForm = () => {
    if (!habitForm.name.trim()) {
      toast.error("Please enter a habit name.");
      return;
    }
    const now = new Date().toISOString();
    const habit: Habit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: state.userId,
      name: habitForm.name.trim(),
      description: habitForm.description.trim(),
      categoryId: habitForm.categoryId || draft.categories[0]?.id || "",
      icon: habitForm.icon,
      color: habitForm.color,
      trackingType: habitForm.trackingType,
      target: Math.max(1, Number(habitForm.target) || 1),
      unit: habitForm.unit.trim(),
      ratingMax: habitForm.trackingType === "rating" ? 5 : undefined,
      allowExceedTarget: habitForm.trackingType === "numerical" || habitForm.trackingType === "quantity",
      schedule: { type: "daily", restDays: [] },
      startDate: habitForm.startDate || todayKey,
      endDate: habitForm.endDate || undefined,
      pausedRanges: [],
      reminders: habitForm.reminderTime
        ? [
            {
              id: `rem-${Date.now()}`,
              time: habitForm.reminderTime,
              weekdays: [0, 1, 2, 3, 4, 5, 6],
              enabled: true,
            },
          ]
        : [],
      status: "active",
      order: draft.habits.length,
      linkedGoalIds: [],
      createdAt: now,
      updatedAt: now,
    };
    updateDraft({ habits: [...draft.habits, habit] });
    setHabitForm({
      ...habitForm,
      name: "",
      description: "",
      reminderTime: "",
    });
    toast.success(`Added "${habit.name}"`);
  };

  const addHabitFromTemplate = (tpl: (typeof HABIT_TEMPLATES)[number]) => {
    const now = new Date().toISOString();
    const matchedCat =
      draft.categories.find((c) => c.id === tpl.categoryId) || draft.categories[0];
    const habit: Habit = {
      id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: state.userId,
      name: tpl.name,
      description: tpl.description,
      categoryId: matchedCat?.id || "",
      icon: tpl.icon,
      color: tpl.color,
      trackingType: tpl.trackingType,
      target: tpl.target,
      unit: tpl.unit || "",
      ratingMax: tpl.ratingMax,
      allowExceedTarget: false,
      schedule: { type: "daily", restDays: [] },
      startDate: todayKey,
      pausedRanges: [],
      reminders: [],
      status: "active",
      order: draft.habits.length,
      linkedGoalIds: [],
      createdAt: now,
      updatedAt: now,
    };
    updateDraft({ habits: [...draft.habits, habit] });
  };

  const updateDraftHabit = (id: string, patch: Partial<Habit>) => {
    updateDraft({
      habits: draft.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    });
  };

  const addHabitReminder = (habit: Habit) => {
    const time = reminderDrafts[habit.id] || "09:00";
    updateDraftHabit(habit.id, {
      reminders: [
        ...(habit.reminders || []),
        { id: `rem-${Date.now()}`, time, weekdays: [0, 1, 2, 3, 4, 5, 6], enabled: true },
      ],
    });
  };

  const addGoalFromForm = () => {
    if (!goalForm.name.trim()) {
      toast.error("Please enter a goal name.");
      return;
    }
    const now = new Date().toISOString();
    const milestones = goalForm.milestoneText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title, idx) => ({
        id: `ms-${Date.now()}-${idx}`,
        title,
        completed: false,
      }));
    const goal: Goal = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: state.userId,
      name: goalForm.name.trim(),
      description: goalForm.description.trim(),
      type: goalForm.type,
      categoryId: goalForm.categoryId || draft.categories[0]?.id || "",
      target: Math.max(1, Number(goalForm.target) || 1),
      currentValue: Math.max(0, Number(goalForm.currentValue) || 0),
      unit: goalForm.unit.trim(),
      deadline: goalForm.deadline || undefined,
      priority: goalForm.priority,
      status: "active",
      milestones,
      linkedHabitIds: [],
      habitContributionMode: "none",
      createdAt: now,
      updatedAt: now,
    };
    updateDraft({ goals: [...draft.goals, goal] });
    setGoalForm({
      ...goalForm,
      name: "",
      description: "",
      milestoneText: "",
    });
  };

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const sorted = [...draft.dashboardLayout].sort((a, b) => a.order - b.order);
    const target = idx + dir;
    if (target < 0 || target >= sorted.length) return;
    const [moved] = sorted.splice(idx, 1);
    sorted.splice(target, 0, moved);
    updateDraft({ dashboardLayout: sorted.map((w, i) => ({ ...w, order: i })) });
  };

  const handleLaunch = () => {
    if (!draft.name.trim()) {
      toast.error("Please enter your name in Step 1 before launching.");
      updateDraft({ step: 0 });
      return;
    }
    setLaunched(true);
    clearOnboardingDraft(state.userId);
    setTimeout(() => {
      completeOnboarding(
        {
          user: {
            name: draft.name.trim(),
            purpose: draft.purpose || PURPOSE_OPTIONS[0],
            language: draft.language,
            timezone: draft.timezone,
            firstDayOfWeek: draft.firstDayOfWeek,
            wakeUpTime: draft.wakeUpTime,
            sleepTime: draft.sleepTime,
            interests: draft.interests,
            customInterest: draft.customInterest.trim() || undefined,
          },
          categories: draft.categories,
          habits: draft.habits,
          goals: draft.goals,
          dashboardLayout: draft.dashboardLayout,
          theme: draft.theme,
          currency: draft.currency,
        },
        true
      );
    }, 1000);
  };

  const canProceed = () => {
    if (draft.step === 0) return draft.name.trim().length > 0 && draft.purpose.trim().length > 0;
    return true;
  };

  const goNext = () => {
    if (!canProceed()) {
      if (!draft.name.trim()) toast.error("Please enter your name to continue.");
      else if (!draft.purpose.trim()) toast.error("Please select your primary purpose to continue.");
      return;
    }
    updateDraft({ step: Math.min(STEP_TITLES.length - 1, draft.step + 1) });
  };

  const goBack = () => {
    updateDraft({ step: Math.max(0, draft.step - 1) });
  };

  const existingCompletedProfiles = users.filter(
    (u) => u.id !== state.userId && u.onboardingCompleted && u.name.trim().length > 0
  );

  if (launched) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-5">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Your space is ready. Let&apos;s make progress.
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Opening your personalised dashboard...
          </p>
        </motion.div>
      </div>
    );
  }

  const progressPct = Math.round(((draft.step + 1) / STEP_TITLES.length) * 100);
  const sortedWidgets = [...draft.dashboardLayout].sort((a, b) => a.order - b.order);

  return (
    <div className="min-h-screen bg-background py-6 px-4 md:py-10">
      <div className="max-w-3xl mx-auto">
        {/* Top branding + progress */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3 gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-display font-bold text-sm">
                MP
              </div>
              <div>
                <p className="font-display font-semibold text-sm text-foreground leading-none">
                  My Progress
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isReturningRestart ? "Update Personalisation" : "New Profile Setup"} · Step {draft.step + 1} of {STEP_TITLES.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {existingCompletedProfiles.length > 0 && (
                <Select onValueChange={(id) => switchUser(id)}>
                  <SelectTrigger className="h-8 text-xs w-auto min-w-[140px]">
                    <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                    <SelectValue placeholder="Switch profile" />
                  </SelectTrigger>
                  <SelectContent>
                    {existingCompletedProfiles.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <span className="text-xs text-muted-foreground font-medium">{progressPct}%</span>
            </div>
          </div>

          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="hidden sm:flex items-center justify-between mt-2.5 gap-1">
            {STEP_TITLES.map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => idx <= draft.step && updateDraft({ step: idx })}
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md transition-colors ${
                  idx === draft.step
                    ? "text-primary bg-primary/10"
                    : idx < draft.step
                    ? "text-foreground/70 hover:bg-muted cursor-pointer"
                    : "text-muted-foreground/60 cursor-default"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Step Content Card */}
        <div className="bg-card border border-border rounded-2xl p-5 md:p-7 shadow-soft">
          <AnimatePresence mode="wait">
            <motion.div
              key={draft.step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {/* STEP 1: Profile */}
              {draft.step === 0 && (
                <>
                  <div>
                    <h1 className="font-display text-2xl font-semibold text-foreground">
                      Let&apos;s personalise your space
                    </h1>
                    <p className="text-sm text-muted-foreground mt-1">
                      {isReturningRestart
                        ? "Update your preferences below. All existing habits and history stay preserved."
                        : "Set up your private profile before opening your dashboard."}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="text-xs font-medium text-foreground">What should we call you? *</label>
                      <Input
                        value={draft.name}
                        onChange={(e) => updateDraft({ name: e.target.value })}
                        placeholder="Enter your name"
                        className="mt-1"
                        autoFocus
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-xs font-medium text-foreground">Primary purpose *</label>
                      <Select value={draft.purpose} onValueChange={(v) => updateDraft({ purpose: v })}>
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Choose your main goal for My Progress" />
                        </SelectTrigger>
                        <SelectContent>
                          {PURPOSE_OPTIONS.map((p) => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground">Preferred language</label>
                      <Select value={draft.language} onValueChange={(v) => updateDraft({ language: v })}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LANGUAGE_OPTIONS.map((l) => (
                            <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground">Timezone</label>
                      <Select value={draft.timezone} onValueChange={(v) => updateDraft({ timezone: v })}>
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from(new Set([draft.timezone, ...COMMON_TIMEZONES])).map((tz) => (
                            <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-medium text-foreground">Week start day</label>
                      <Select
                        value={String(draft.firstDayOfWeek)}
                        onValueChange={(v) => updateDraft({ firstDayOfWeek: Number(v) as 0 | 1 })}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Monday</SelectItem>
                          <SelectItem value="0">Sunday</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-foreground">Wake-up time</label>
                        <Input
                          type="time"
                          value={draft.wakeUpTime}
                          onChange={(e) => updateDraft({ wakeUpTime: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-foreground">Sleep time</label>
                        <Input
                          type="time"
                          value={draft.sleepTime}
                          onChange={(e) => updateDraft({ sleepTime: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-foreground block mb-2">
                      Interests (select any)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {INTEREST_OPTIONS.map((item) => {
                        const selected = draft.interests.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleInterest(item)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                              selected
                                ? "bg-primary/10 border-primary text-primary"
                                : "bg-background border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {selected ? "✓ " : ""}{item}
                          </button>
                        );
                      })}
                    </div>
                    <Input
                      value={draft.customInterest}
                      onChange={(e) => updateDraft({ customInterest: e.target.value })}
                      placeholder="Custom interest (optional)..."
                      className="mt-2.5 h-9 text-xs"
                    />
                  </div>
                </>
              )}

              {/* STEP 2: Categories */}
              {draft.step === 1 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Organise with custom categories
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Templates are optional suggestions — rename, reorder, remove, or create unlimited categories.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="New category name..."
                      className="flex-1"
                      onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                    />
                    <Select value={newCatIcon} onValueChange={setNewCatIcon}>
                      <SelectTrigger className="sm:w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SELECTABLE_ICON_NAMES.map((ic) => (
                          <SelectItem key={ic} value={ic}>{ic}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-1 flex-wrap">
                      {COLOR_PALETTE.slice(0, 6).map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setNewCatColor(c.value)}
                          className={`w-6 h-6 rounded-full border-2 ${
                            newCatColor === c.value ? "border-foreground scale-110" : "border-transparent"
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>
                    <Button variant="outline" onClick={handleAddCategory}>
                      <Plus className="w-4 h-4 mr-1" /> Add
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {draft.categories.map((cat, idx) => (
                      <div
                        key={cat.id}
                        className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border bg-background"
                      >
                        <HabitIcon icon={cat.icon} color={cat.color} size="sm" />
                        {editingCatId === cat.id ? (
                          <Input
                            value={cat.name}
                            onChange={(e) =>
                              updateDraft({
                                categories: draft.categories.map((c) =>
                                  c.id === cat.id ? { ...c, name: e.target.value } : c
                                ),
                              })
                            }
                            onBlur={() => setEditingCatId(null)}
                            onKeyDown={(e) => e.key === "Enter" && setEditingCatId(null)}
                            className="h-8 flex-1"
                            autoFocus
                          />
                        ) : (
                          <span className="flex-1 text-sm font-medium text-foreground truncate">
                            {cat.name}
                          </span>
                        )}
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEditingCatId(cat.id)}
                            className="p-1 text-muted-foreground hover:text-foreground"
                            title="Rename"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveCategory(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveCategory(idx, 1)}
                            disabled={idx === draft.categories.length - 1}
                            className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateDraft({
                                categories: draft.categories.filter((c) => c.id !== cat.id),
                              })
                            }
                            className="p-1 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* STEP 3: Habits */}
              {draft.step === 2 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Create your habits (optional)
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Add unlimited habits or skip this step and add them later.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        value={habitForm.name}
                        onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })}
                        placeholder="Habit name (e.g., Read 20 pages)"
                      />
                      <Select
                        value={habitForm.categoryId}
                        onValueChange={(v) => setHabitForm({ ...habitForm, categoryId: v })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                          {draft.categories.map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      value={habitForm.description}
                      onChange={(e) => setHabitForm({ ...habitForm, description: e.target.value })}
                      placeholder="Short description (optional)"
                      className="text-xs h-9"
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <Select
                        value={habitForm.trackingType}
                        onValueChange={(v) =>
                          setHabitForm({ ...habitForm, trackingType: v as TrackingType })
                        }
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="boolean">Boolean</SelectItem>
                          <SelectItem value="numerical">Numerical</SelectItem>
                          <SelectItem value="duration">Duration</SelectItem>
                          <SelectItem value="quantity">Quantity</SelectItem>
                          <SelectItem value="avoidance">Avoidance</SelectItem>
                          <SelectItem value="rating">Rating</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min={1}
                        value={habitForm.target}
                        onChange={(e) => setHabitForm({ ...habitForm, target: Number(e.target.value) })}
                        placeholder="Target"
                        className="h-9 text-xs"
                      />
                      <Input
                        value={habitForm.unit}
                        onChange={(e) => setHabitForm({ ...habitForm, unit: e.target.value })}
                        placeholder="Unit (km, min...)"
                        className="h-9 text-xs"
                      />
                      <Input
                        type="time"
                        value={habitForm.reminderTime}
                        onChange={(e) => setHabitForm({ ...habitForm, reminderTime: e.target.value })}
                        className="h-9 text-xs"
                        title="Optional reminder time"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1">
                        {COLOR_PALETTE.slice(0, 7).map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => setHabitForm({ ...habitForm, color: c.value })}
                            className={`w-5 h-5 rounded-full border-2 ${
                              habitForm.color === c.value ? "border-foreground" : "border-transparent"
                            }`}
                            style={{ backgroundColor: c.value }}
                          />
                        ))}
                      </div>
                      <Button variant="outline" size="sm" onClick={addHabitFromForm}>
                        <Plus className="w-4 h-4 mr-1" /> Add Another Habit
                      </Button>
                    </div>
                  </div>

                  {draft.habits.length > 0 && (
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {draft.habits.map((h) => {
                        const cat = draft.categories.find((c) => c.id === h.categoryId);
                        return (
                          <div
                            key={h.id}
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border bg-background"
                          >
                            <HabitIcon icon={h.icon} color={h.color} size="sm" />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium text-foreground truncate">{h.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {cat?.name || "General"} · {h.trackingType} · {formatTargetLabel(h)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateDraft({ habits: draft.habits.filter((x) => x.id !== h.id) })
                              }
                              className="p-1 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      Optional templates (editable in next steps):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {HABIT_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.name}
                          type="button"
                          onClick={() => addHabitFromTemplate(tpl)}
                          className="text-xs px-2.5 py-1.5 rounded-full border border-border bg-background hover:border-primary hover:text-primary transition-colors"
                        >
                          + {tpl.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/* STEP 4: Tracking Preferences */}
              {draft.step === 3 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Fine-tune tracking preferences
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Configure Boolean, Numerical, Duration, Quantity, Avoidance, or Rating tracking for each habit.
                    </p>
                  </div>

                  {draft.habits.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                      No habits added yet. Skip ahead or go back to Step 3 to add habits.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                      {draft.habits.map((h) => (
                        <div key={h.id} className="p-3.5 rounded-xl border border-border space-y-2.5">
                          <div className="flex items-center gap-2.5">
                            <HabitIcon icon={h.icon} color={h.color} size="sm" />
                            <span className="font-medium text-sm text-foreground">{h.name}</span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <Select
                              value={h.trackingType}
                              onValueChange={(v) =>
                                updateDraftHabit(h.id, {
                                  trackingType: v as TrackingType,
                                  ratingMax: v === "rating" ? h.ratingMax || 5 : undefined,
                                })
                              }
                            >
                              <SelectTrigger className="h-8 text-xs">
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
                            <Input
                              type="number"
                              min={1}
                              value={h.target}
                              onChange={(e) =>
                                updateDraftHabit(h.id, { target: Math.max(1, Number(e.target.value) || 1) })
                              }
                              placeholder="Daily target"
                              className="h-8 text-xs"
                            />
                            <Input
                              type="number"
                              min={0}
                              value={h.weeklyTarget || ""}
                              onChange={(e) =>
                                updateDraftHabit(h.id, {
                                  weeklyTarget: e.target.value ? Number(e.target.value) : undefined,
                                })
                              }
                              placeholder="Weekly (opt)"
                              className="h-8 text-xs"
                            />
                            <Input
                              value={h.unit || ""}
                              onChange={(e) => updateDraftHabit(h.id, { unit: e.target.value })}
                              placeholder="Unit"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>Count exceeding target as extra progress</span>
                            <Switch
                              checked={h.allowExceedTarget}
                              onCheckedChange={(v) => updateDraftHabit(h.id, { allowExceedTarget: v })}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* STEP 5: Scheduling & Reminders */}
              {draft.step === 4 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Schedules, rest days & reminders
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Rest days and unscheduled days never count as missed or break streaks.
                    </p>
                  </div>

                  {draft.habits.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground border border-dashed border-border rounded-xl">
                      No habits to schedule yet. Feel free to skip this step.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                      {draft.habits.map((h) => (
                        <div key={h.id} className="p-3.5 rounded-xl border border-border space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <HabitIcon icon={h.icon} color={h.color} size="sm" />
                              <span className="font-medium text-sm">{h.name}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">{describeSchedule(h)}</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <Select
                              value={h.schedule.type}
                              onValueChange={(v) =>
                                updateDraftHabit(h.id, {
                                  schedule: {
                                    ...h.schedule,
                                    type: v as ScheduleType,
                                    weekdays:
                                      v === "weekdays" ? h.schedule.weekdays || [1, 2, 3, 4, 5] : h.schedule.weekdays,
                                    daysPerWeek:
                                      v === "days_per_week" ? h.schedule.daysPerWeek || 3 : h.schedule.daysPerWeek,
                                    intervalDays:
                                      v === "interval" ? h.schedule.intervalDays || 2 : h.schedule.intervalDays,
                                  },
                                })
                              }
                            >
                              <SelectTrigger className="h-8 text-xs">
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
                            <Input
                              type="date"
                              value={h.startDate}
                              onChange={(e) => updateDraftHabit(h.id, { startDate: e.target.value })}
                              className="h-8 text-xs"
                              title="Start date"
                            />
                            <Input
                              type="date"
                              value={h.endDate || ""}
                              onChange={(e) => updateDraftHabit(h.id, { endDate: e.target.value || undefined })}
                              className="h-8 text-xs"
                              title="End date (optional)"
                            />
                          </div>

                          {h.schedule.type === "weekdays" && (
                            <div className="flex flex-wrap gap-1.5">
                              {WEEKDAYS.map((day, idx) => {
                                const active = (h.schedule.weekdays || []).includes(idx);
                                return (
                                  <button
                                    key={day}
                                    type="button"
                                    onClick={() => {
                                      const cur = h.schedule.weekdays || [];
                                      const next = active ? cur.filter((d) => d !== idx) : [...cur, idx];
                                      updateDraftHabit(h.id, {
                                        schedule: { ...h.schedule, weekdays: next },
                                      });
                                    }}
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

                          {h.schedule.type === "days_per_week" && (
                            <div className="flex items-center gap-2 text-xs">
                              <span>Target</span>
                              <Input
                                type="number"
                                min={1}
                                max={7}
                                value={h.schedule.daysPerWeek || 3}
                                onChange={(e) =>
                                  updateDraftHabit(h.id, {
                                    schedule: {
                                      ...h.schedule,
                                      daysPerWeek: Math.max(1, Math.min(7, Number(e.target.value) || 3)),
                                    },
                                  })
                                }
                                className="h-8 w-16 text-xs"
                              />
                              <span>days per week</span>
                            </div>
                          )}

                          {h.schedule.type === "interval" && (
                            <div className="flex items-center gap-2 text-xs">
                              <span>Repeat every</span>
                              <Input
                                type="number"
                                min={1}
                                value={h.schedule.intervalDays || 2}
                                onChange={(e) =>
                                  updateDraftHabit(h.id, {
                                    schedule: { ...h.schedule, intervalDays: Math.max(1, Number(e.target.value) || 2) },
                                  })
                                }
                                className="h-8 w-20 text-xs"
                              />
                              <span>days</span>
                            </div>
                          )}

                          <div>
                            <p className="text-[11px] text-muted-foreground mb-1">Rest days (optional):</p>
                            <div className="flex flex-wrap gap-1">
                              {WEEKDAYS.map((day, idx) => {
                                const isRest = (h.schedule.restDays || []).includes(idx);
                                return (
                                  <button
                                    key={day}
                                    type="button"
                                    onClick={() => {
                                      const cur = h.schedule.restDays || [];
                                      const next = isRest ? cur.filter((d) => d !== idx) : [...cur, idx];
                                      updateDraftHabit(h.id, {
                                        schedule: { ...h.schedule, restDays: next },
                                      });
                                    }}
                                    className={`px-2 py-0.5 text-[11px] rounded border ${
                                      isRest
                                        ? "bg-muted border-foreground/30 text-foreground font-medium"
                                        : "border-border/70 text-muted-foreground"
                                    }`}
                                  >
                                    {day}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-border/70 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <Bell className="w-3.5 h-3.5 text-muted-foreground" />
                              <span className="text-[11px] text-muted-foreground">Reminders:</span>
                              <Input
                                type="time"
                                value={reminderDrafts[h.id] || "09:00"}
                                onChange={(e) =>
                                  setReminderDrafts((prev) => ({ ...prev, [h.id]: e.target.value }))
                                }
                                className="h-7 w-28 text-xs"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs px-2"
                                onClick={() => addHabitReminder(h)}
                              >
                                <Plus className="w-3 h-3 mr-1" /> Add
                              </Button>
                            </div>
                            {(h.reminders || []).length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {h.reminders.map((r) => (
                                  <span
                                    key={r.id}
                                    className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-muted text-foreground"
                                  >
                                    {r.time}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDraftHabit(h.id, {
                                          reminders: h.reminders.filter((x) => x.id !== r.id),
                                        })
                                      }
                                      className="text-muted-foreground hover:text-destructive"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* STEP 6: Goals */}
              {draft.step === 5 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Add long-term goals (optional)
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Define bigger milestones such as reading 12 books, running 100 km, or saving toward a target.
                    </p>
                  </div>

                  <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Input
                        value={goalForm.name}
                        onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                        placeholder="Goal name (e.g., Read 12 books)"
                      />
                      <Select
                        value={goalForm.type}
                        onValueChange={(v) => setGoalForm({ ...goalForm, type: v as GoalType })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="numerical">Numerical</SelectItem>
                          <SelectItem value="financial">Financial</SelectItem>
                          <SelectItem value="duration">Duration</SelectItem>
                          <SelectItem value="milestone">Milestone-based</SelectItem>
                          <SelectItem value="percentage">Percentage</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Textarea
                      value={goalForm.description}
                      onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                      placeholder="Description (optional)"
                      rows={2}
                      className="text-xs resize-none"
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <Input
                        type="number"
                        value={goalForm.target}
                        onChange={(e) => setGoalForm({ ...goalForm, target: Number(e.target.value) })}
                        placeholder="Target"
                        className="h-9 text-xs"
                      />
                      <Input
                        value={goalForm.unit}
                        onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
                        placeholder="Unit (books, km...)"
                        className="h-9 text-xs"
                      />
                      <Input
                        type="date"
                        value={goalForm.deadline}
                        onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                        className="h-9 text-xs"
                      />
                      <Select
                        value={goalForm.priority}
                        onValueChange={(v) => setGoalForm({ ...goalForm, priority: v as GoalPriority })}
                      >
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low Priority</SelectItem>
                          <SelectItem value="medium">Medium Priority</SelectItem>
                          <SelectItem value="high">High Priority</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Input
                      value={goalForm.milestoneText}
                      onChange={(e) => setGoalForm({ ...goalForm, milestoneText: e.target.value })}
                      placeholder="Optional milestones separated by commas"
                      className="h-9 text-xs"
                    />
                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" onClick={addGoalFromForm}>
                        <Plus className="w-4 h-4 mr-1" /> Add Goal
                      </Button>
                    </div>
                  </div>

                  {draft.goals.length > 0 && (
                    <div className="space-y-2">
                      {draft.goals.map((g) => (
                        <div
                          key={g.id}
                          className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-border bg-background"
                        >
                          <div>
                            <p className="text-sm font-medium text-foreground">{g.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Target: {g.target} {g.unit} · {g.priority} priority
                              {g.deadline ? ` · Due ${g.deadline}` : ""}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateDraft({ goals: draft.goals.filter((x) => x.id !== g.id) })}
                            className="p-1 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* STEP 7: Dashboard Configuration & Arrange */}
              {draft.step === 6 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-foreground">
                      Choose & arrange your dashboard
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Toggle widgets, pick their order, and choose your theme.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-foreground">Theme</label>
                      <div className="grid grid-cols-3 gap-1.5 mt-1.5">
                        {(["light", "dark", "system"] as ThemeMode[]).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => updateDraft({ theme: t })}
                            className={`py-2 px-3 rounded-lg border text-xs font-medium capitalize transition-colors ${
                              draft.theme === t
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-foreground">Preferred currency</label>
                      <Select value={draft.currency} onValueChange={(v) => updateDraft({ currency: v })}>
                        <SelectTrigger className="mt-1.5 h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CURRENCY_OPTIONS.map((c) => (
                            <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-foreground mb-2">
                      Dashboard widgets (toggle or reorder)
                    </p>
                    <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                      {sortedWidgets.map((widget, idx) => {
                        const def = DEFAULT_DASHBOARD_WIDGETS.find((d) => d.type === widget.type);
                        if (!def) return null;
                        return (
                          <div
                            key={widget.id}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-background"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-foreground">{def.label}</p>
                              <p className="text-[11px] text-muted-foreground truncate">{def.description}</p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveWidget(idx, -1)}
                                disabled={idx === 0}
                                className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveWidget(idx, 1)}
                                disabled={idx === sortedWidgets.length - 1}
                                className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>
                              <Switch
                                checked={widget.visible}
                                onCheckedChange={(v) =>
                                  updateDraft({
                                    dashboardLayout: draft.dashboardLayout.map((w) =>
                                      w.id === widget.id ? { ...w, visible: v } : w
                                    ),
                                  })
                                }
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* STEP 8: Review & Launch */}
              {draft.step === 7 && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-foreground">
                        Review & launch
                      </h2>
                      <p className="text-sm text-muted-foreground mt-1">
                        Confirm your setup before launching your personalised dashboard.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setShowPreview((p) => !p)}>
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      {showPreview ? "Summary" : "Preview"}
                    </Button>
                  </div>

                  {!showPreview ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        {
                          title: "Profile",
                          step: 0,
                          lines: [
                            `Name: ${draft.name || "—"}`,
                            `Purpose: ${draft.purpose || "—"}`,
                            `Timezone: ${draft.timezone}`,
                            `Week starts: ${draft.firstDayOfWeek === 1 ? "Monday" : "Sunday"}`,
                            draft.wakeUpTime || draft.sleepTime
                              ? `Routine: ${draft.wakeUpTime || "—"} to ${draft.sleepTime || "—"}`
                              : "Routine: Not set",
                          ],
                        },
                        {
                          title: "Categories",
                          step: 1,
                          lines: [
                            `${draft.categories.length} categories configured`,
                            draft.categories.slice(0, 4).map((c) => c.name).join(", ") || "None",
                          ],
                        },
                        {
                          title: "Habits & Tracking",
                          step: 2,
                          lines: [
                            `${draft.habits.length} habit${draft.habits.length === 1 ? "" : "s"}`,
                            ...draft.habits.slice(0, 3).map((h) => `• ${h.name} (${h.trackingType})`),
                          ],
                        },
                        {
                          title: "Schedules & Reminders",
                          step: 4,
                          lines: [
                            `${draft.habits.reduce((sum, h) => sum + (h.reminders?.length || 0), 0)} reminder(s) set`,
                            ...draft.habits.slice(0, 3).map((h) => `• ${h.name}: ${describeSchedule(h)}`),
                          ],
                        },
                        {
                          title: "Goals",
                          step: 5,
                          lines: [
                            `${draft.goals.length} goal${draft.goals.length === 1 ? "" : "s"}`,
                            ...draft.goals.slice(0, 2).map((g) => `• ${g.name}`),
                          ],
                        },
                        {
                          title: "Dashboard & Theme",
                          step: 6,
                          lines: [
                            `Theme: ${draft.theme}`,
                            `Currency: ${draft.currency}`,
                            `${draft.dashboardLayout.filter((w) => w.visible).length} visible widgets`,
                          ],
                        },
                      ].map((sec) => (
                        <div key={sec.title} className="p-3.5 rounded-xl border border-border bg-muted/25">
                          <div className="flex items-center justify-between mb-1.5">
                            <p className="text-xs font-semibold text-foreground">{sec.title}</p>
                            <button
                              type="button"
                              onClick={() => updateDraft({ step: sec.step })}
                              className="text-[11px] text-primary hover:underline"
                            >
                              Edit
                            </button>
                          </div>
                          {sec.lines.map((line, i) => (
                            <p key={i} className="text-xs text-muted-foreground truncate">
                              {line}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl border border-border bg-background space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-display font-semibold text-foreground">
                            Hello, {draft.name}
                          </p>
                          <p className="text-xs text-muted-foreground">Preview of your dashboard widgets</p>
                        </div>
                        <span className="text-xs font-semibold text-primary px-2.5 py-1 rounded-full bg-primary/10">
                          0% today
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {sortedWidgets
                          .filter((w) => w.visible)
                          .map((w) => {
                            const meta = DEFAULT_DASHBOARD_WIDGETS.find((d) => d.type === w.type);
                            return (
                              <div
                                key={w.id}
                                className="p-2.5 rounded-lg border border-border bg-card text-xs font-medium text-foreground"
                              >
                                {meta?.label || w.type}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between mt-5 gap-3">
          <Button variant="outline" onClick={goBack} disabled={draft.step === 0}>
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back
          </Button>

          <div className="flex items-center gap-2">
            {draft.step >= 2 && draft.step <= 5 && (
              <Button variant="ghost" onClick={goNext} className="text-muted-foreground">
                Skip
              </Button>
            )}
            {draft.step < STEP_TITLES.length - 1 ? (
              <Button onClick={goNext}>
                Continue
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            ) : (
              <Button onClick={handleLaunch}>
                <Check className="w-4 h-4 mr-1.5" />
                Launch Dashboard
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
