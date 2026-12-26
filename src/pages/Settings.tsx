import { useRef, useState } from "react";
import {
  Download,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  ChevronUp,
  ChevronDown,
  Bell,
  UserPlus,
  Users,
} from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HabitIcon } from "@/components/HabitIcon";
import { useAppStore } from "@/lib/store";
import { ACCENT_PRESETS, COLOR_PALETTE } from "@/lib/colors";
import {
  COMMON_TIMEZONES,
  CURRENCY_OPTIONS,
  DEFAULT_DASHBOARD_WIDGETS,
  LANGUAGE_OPTIONS,
  createDefaultDashboardLayout,
} from "@/lib/defaults";
import {
  createBackupSnapshot,
  deleteBackupSnapshot,
  downloadFile,
  exportFinanceCsv,
  exportHabitEntriesCsv,
  exportJournalCsv,
  loadBackups,
  validateImportPayload,
} from "@/lib/storage";
import { requestNotificationPermission } from "@/lib/reminders";
import { compressImageFile } from "@/lib/imageUtils";
import type { BackupSnapshot, DensityOption, FontSizeOption, ThemeMode, TrackingType } from "@/types";
import { toast } from "sonner";

export const Settings = () => {
  const {
    state,
    users,
    todayKey,
    updateProfile,
    updatePreferences,
    updateDashboardLayout,
    addCategory,
    deleteCategory,
    createNewUser,
    switchUser,
    deleteUserProfile,
    restartOnboardingSafely,
    replaceFullState,
    deleteSelectedData,
    resetAllData,
  } = useAppStore();

  const [backups, setBackups] = useState<BackupSnapshot[]>(() => loadBackups(state.userId));
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0].value);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [wipeConfirmOpen, setWipeConfirmOpen] = useState(false);
  const [selectedWipes, setSelectedWipes] = useState<
    Array<"entries" | "habits" | "goals" | "journal" | "finance" | "focus" | "gamification">
  >([]);
  const importRef = useRef<HTMLInputElement>(null);
  const avatarRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await compressImageFile(file, 256, 0.8);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    updateProfile({ avatarDataUrl: res.dataUrl });
    toast.success("Profile photo updated");
  };

  const handleExportJson = () => {
    downloadFile(
      `my-progress-backup-${todayKey}.json`,
      JSON.stringify(state, null, 2),
      "application/json"
    );
    toast.success("JSON backup downloaded");
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = validateImportPayload(text, state.userId);
    if (!res.ok) {
      toast.error("Import failed", { description: res.error });
      return;
    }
    replaceFullState({ ...res.state, userId: state.userId, user: { ...res.state.user, id: state.userId } });
    toast.success("Data imported successfully!");
    if (importRef.current) importRef.current.value = "";
  };

  const handleCreateSnapshot = () => {
    const res = createBackupSnapshot(state);
    if (!res.ok) {
      toast.error(res.error || "Could not create backup");
      return;
    }
    setBackups(loadBackups(state.userId));
    toast.success("Manual backup snapshot saved");
  };

  const handleRestoreSnapshot = (snap: BackupSnapshot) => {
    replaceFullState(snap.state);
    toast.success(`Restored backup: ${snap.label}`);
  };

  const orderedWidgets = [...state.dashboardLayout].sort((a, b) => a.order - b.order);

  const moveWidget = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderedWidgets.length) return;
    const next = [...orderedWidgets];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateDashboardLayout(next.map((w, i) => ({ ...w, order: i })));
  };

  const toggleWipeKey = (
    key: "entries" | "habits" | "goals" | "journal" | "finance" | "focus" | "gamification"
  ) => {
    setSelectedWipes((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <Layout maxWidthClass="max-w-4xl">
      <header className="mb-6">
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
          Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Personalise appearance, modules, gamification, notifications, and data ownership
        </p>
      </header>

      <Tabs defaultValue="profile" className="space-y-5">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
          <TabsTrigger value="categories">Categories & Defaults</TabsTrigger>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="gamification">Gamification</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
        </TabsList>

        {/* PROFILE */}
        <TabsContent value="profile" className="soft-card p-5 space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full border border-border bg-muted flex items-center justify-center overflow-hidden text-lg font-display font-semibold text-muted-foreground">
              {state.user.avatarDataUrl ? (
                <img src={state.user.avatarDataUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                (state.user.name || "MP").slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="space-y-1.5">
              <input ref={avatarRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              <Button variant="outline" size="sm" onClick={() => avatarRef.current?.click()}>
                Upload Photo
              </Button>
              {state.user.avatarDataUrl && (
                <button
                  type="button"
                  onClick={() => updateProfile({ avatarDataUrl: undefined })}
                  className="block text-xs text-muted-foreground hover:text-destructive"
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="text-xs font-medium">Display Name</label>
              <Input
                value={state.user.name}
                onChange={(e) => updateProfile({ name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Language</label>
              <Select value={state.user.language} onValueChange={(v) => updateProfile({ language: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map((l) => (
                    <SelectItem key={l.code} value={l.code}>{l.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Timezone</label>
              <Select value={state.user.timezone} onValueChange={(v) => updateProfile({ timezone: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Array.from(new Set([state.user.timezone, ...COMMON_TIMEZONES])).map((tz) => (
                    <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Currency (Finance)</label>
              <Select value={state.preferences.currency} onValueChange={(v) => updatePreferences({ currency: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CURRENCY_OPTIONS.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium text-foreground">Restart Personalisation Setup</p>
                <p className="text-xs text-muted-foreground">
                  Re-run the 8-step setup anytime without deleting existing habits, history, goals, badges, or points.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={restartOnboardingSafely}>
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Restart Personalisation Setup
              </Button>
            </div>

            {import.meta.env.DEV && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-dashed border-primary/40 bg-primary/5 flex-wrap">
                <div>
                  <p className="text-xs font-semibold text-primary">Developer Mode: Test Onboarding</p>
                  <p className="text-[11px] text-muted-foreground">
                    Opens a fresh new user profile for testing (or visit <code>?resetOnboarding=1</code>).
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={createNewUser}>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Simulate New User
                </Button>
              </div>
            )}
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-primary" /> Local User Profiles
                </p>
                <p className="text-xs text-muted-foreground">
                  Every profile has completely isolated habits, categories, goals, journal, finance, badges, and points.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={createNewUser}>
                <UserPlus className="w-3.5 h-3.5 mr-1.5" /> New Profile
              </Button>
            </div>

            <div className="space-y-2">
              {users.map((u) => {
                const isActive = u.id === state.userId;
                return (
                  <div
                    key={u.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border text-xs ${
                      isActive ? "border-primary/40 bg-primary/5" : "border-border bg-background"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">
                        {u.name || "Setup incomplete"}
                        {isActive && <span className="ml-2 text-[10px] text-primary font-semibold">Active</span>}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {u.onboardingCompleted ? "Onboarding completed" : "Pending setup"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isActive && (
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => switchUser(u.id)}>
                          Switch
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          deleteUserProfile(u.id);
                          toast.success("Profile removed");
                        }}
                        title="Delete profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* APPEARANCE */}
        <TabsContent value="appearance" className="soft-card p-5 space-y-5">
          <div>
            <label className="text-xs font-semibold text-foreground block mb-2">Theme</label>
            <div className="grid grid-cols-3 gap-2">
              {(["light", "dark", "system"] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => updatePreferences({ theme: t })}
                  className={`py-2.5 rounded-lg border text-sm font-medium capitalize transition-colors ${
                    state.preferences.theme === t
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
            <label className="text-xs font-semibold text-foreground block mb-2">Accent Colour</label>
            <div className="flex flex-wrap gap-2">
              {ACCENT_PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => updatePreferences({ accentColor: p.key })}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${
                    state.preferences.accentColor === p.key
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: p.swatch }} />
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-2">Font Size</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(["small", "normal", "large"] as FontSizeOption[]).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => updatePreferences({ fontSize: fs })}
                    className={`py-2 rounded-lg border text-xs font-medium capitalize ${
                      state.preferences.fontSize === fs
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {fs}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-foreground block mb-2">Layout Density</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(["comfortable", "compact"] as DensityOption[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updatePreferences({ density: d })}
                    className={`py-2 rounded-lg border text-xs font-medium capitalize ${
                      state.preferences.density === d
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-border pt-4 space-y-2.5">
            <label className="text-xs font-semibold text-foreground block">Optional Modules</label>
            {(["goals", "badges", "journal", "finance", "focus"] as const).map((mod) => (
              <div key={mod} className="flex items-center justify-between text-sm">
                <span className="capitalize">{mod === "focus" ? "Focus Timer" : mod}</span>
                <Switch
                  checked={state.preferences.enabledModules[mod] !== false}
                  onCheckedChange={(v) =>
                    updatePreferences({
                      enabledModules: { ...state.preferences.enabledModules, [mod]: v },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </TabsContent>

        {/* CATEGORIES & HABIT DEFAULTS */}
        <TabsContent value="categories" className="soft-card p-5 space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold">Custom Categories</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name..."
                className="flex-1"
              />
              <div className="flex items-center gap-1">
                {COLOR_PALETTE.slice(0, 6).map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setNewCatColor(c.value)}
                    className={`w-5 h-5 rounded-full border-2 ${
                      newCatColor === c.value ? "border-foreground" : "border-transparent"
                    }`}
                    style={{ backgroundColor: c.value }}
                  />
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() => {
                  if (!newCatName.trim()) return;
                  addCategory({ name: newCatName.trim(), icon: "Sparkles", color: newCatColor });
                  setNewCatName("");
                  toast.success("Category added");
                }}
              >
                <Plus className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {state.categories.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border">
                  <div className="flex items-center gap-2 min-w-0">
                    <HabitIcon icon={c.icon} color={c.color} size="sm" />
                    <span className="text-sm font-medium truncate">{c.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteCategory(c.id)}
                    className="text-muted-foreground hover:text-destructive p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Default Habit Tracking Type</label>
              <Select
                value={state.preferences.habitDefaults.trackingType}
                onValueChange={(v) =>
                  updatePreferences({
                    habitDefaults: {
                      ...state.preferences.habitDefaults,
                      trackingType: v as TrackingType,
                    },
                  })
                }
              >
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="boolean">Boolean</SelectItem>
                  <SelectItem value="numerical">Numerical</SelectItem>
                  <SelectItem value="duration">Duration</SelectItem>
                  <SelectItem value="quantity">Quantity</SelectItem>
                  <SelectItem value="avoidance">Avoidance</SelectItem>
                  <SelectItem value="rating">Rating</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium">Default Reminder Time</label>
              <Input
                type="time"
                value={state.preferences.habitDefaults.reminderTime}
                onChange={(e) =>
                  updatePreferences({
                    habitDefaults: { ...state.preferences.habitDefaults, reminderTime: e.target.value },
                  })
                }
                className="mt-1"
              />
            </div>
          </div>
        </TabsContent>

        {/* DASHBOARD LAYOUT */}
        <TabsContent value="dashboard" className="soft-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold">Dashboard Widgets</h2>
              <p className="text-xs text-muted-foreground">Add, remove, and reorder widgets on your home screen.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                updateDashboardLayout(createDefaultDashboardLayout());
                toast.success("Layout reset to default");
              }}
            >
              Reset Layout
            </Button>
          </div>
          <div className="space-y-2">
            {orderedWidgets.map((w, idx) => {
              const meta = DEFAULT_DASHBOARD_WIDGETS.find((d) => d.type === w.type);
              return (
                <div key={w.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{meta?.label || w.type}</p>
                    <p className="text-xs text-muted-foreground">{meta?.description}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveWidget(idx, -1)} disabled={idx === 0}>
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => moveWidget(idx, 1)} disabled={idx === orderedWidgets.length - 1}>
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                    <Switch
                      checked={w.visible}
                      onCheckedChange={(v) =>
                        updateDashboardLayout(
                          orderedWidgets.map((x) => (x.id === w.id ? { ...x, visible: v } : x))
                        )
                      }
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        {/* GAMIFICATION */}
        <TabsContent value="gamification" className="soft-card p-5 space-y-4">
          <div className="space-y-3">
            {[
              { key: "enabled", label: "Enable Gamification System" },
              { key: "badgesEnabled", label: "Enable Badges & Achievements" },
              { key: "pointsEnabled", label: "Enable Points & Levels" },
              { key: "celebrationsEnabled", label: "Show Badge Unlock Celebrations" },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between text-sm">
                <span>{item.label}</span>
                <Switch
                  checked={Boolean(state.preferences.gamification[item.key as "enabled"])}
                  onCheckedChange={(v) =>
                    updatePreferences({
                      gamification: {
                        ...state.preferences.gamification,
                        [item.key]: v,
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>

          <div className="border-t border-border pt-4 space-y-3">
            <h3 className="text-xs font-semibold text-foreground">Point Values</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { key: "habitComplete", label: "Complete habit" },
                { key: "focusSession", label: "Focus session" },
                { key: "perfectDayBonus", label: "Perfect day bonus" },
                { key: "perfectWeekBonus", label: "Perfect week bonus" },
                { key: "streak7Bonus", label: "7-day streak bonus" },
                { key: "goalCompleteBonus", label: "Goal completion" },
              ].map((pv) => (
                <div key={pv.key}>
                  <label className="text-[11px] text-muted-foreground">{pv.label}</label>
                  <Input
                    type="number"
                    min={0}
                    value={state.preferences.gamification.pointValues[pv.key as "habitComplete"]}
                    onChange={(e) =>
                      updatePreferences({
                        gamification: {
                          ...state.preferences.gamification,
                          pointValues: {
                            ...state.preferences.gamification.pointValues,
                            [pv.key]: Math.max(0, parseInt(e.target.value || "0", 10)),
                          },
                        },
                      })
                    }
                    className="mt-1 h-9 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* NOTIFICATIONS */}
        <TabsContent value="notifications" className="soft-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Global Notifications</p>
              <p className="text-xs text-muted-foreground">Optional — never compulsory.</p>
            </div>
            <Switch
              checked={state.preferences.notifications.enabled}
              onCheckedChange={async (v) => {
                if (v) await requestNotificationPermission();
                updatePreferences({
                  notifications: { ...state.preferences.notifications, enabled: v },
                });
              }}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Daily summary</span>
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={state.preferences.notifications.dailySummaryTime}
                  onChange={(e) =>
                    updatePreferences({
                      notifications: { ...state.preferences.notifications, dailySummaryTime: e.target.value },
                    })
                  }
                  className="h-8 w-28 text-xs"
                />
                <Switch
                  checked={state.preferences.notifications.dailySummary}
                  onCheckedChange={(v) =>
                    updatePreferences({
                      notifications: { ...state.preferences.notifications, dailySummary: v },
                    })
                  }
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Goal deadline alerts</span>
              <Switch
                checked={state.preferences.notifications.goalDeadlines}
                onCheckedChange={(v) =>
                  updatePreferences({
                    notifications: { ...state.preferences.notifications, goalDeadlines: v },
                  })
                }
              />
            </div>
          </div>
          <div className="border-t border-border pt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-primary" /> Quiet Hours
              </span>
              <Switch
                checked={state.preferences.notifications.quietHoursEnabled}
                onCheckedChange={(v) =>
                  updatePreferences({
                    notifications: { ...state.preferences.notifications, quietHoursEnabled: v },
                  })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Start</label>
                <Input
                  type="time"
                  value={state.preferences.notifications.quietHoursStart}
                  onChange={(e) =>
                    updatePreferences({
                      notifications: { ...state.preferences.notifications, quietHoursStart: e.target.value },
                    })
                  }
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">End</label>
                <Input
                  type="time"
                  value={state.preferences.notifications.quietHoursEnd}
                  onChange={(e) =>
                    updatePreferences({
                      notifications: { ...state.preferences.notifications, quietHoursEnd: e.target.value },
                    })
                  }
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* DATA MANAGEMENT */}
        <TabsContent value="data" className="space-y-4">
          <div className="soft-card p-5 space-y-3">
            <h2 className="font-display text-base font-semibold">Export & Import</h2>
            <p className="text-xs text-muted-foreground">
              You have full ownership of your data. Export JSON for complete backups or CSV for spreadsheets.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExportJson}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> Export JSON
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadFile(`habits-${todayKey}.csv`, exportHabitEntriesCsv(state), "text/csv;charset=utf-8;")
                }
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Habits CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadFile(`journal-${todayKey}.csv`, exportJournalCsv(state), "text/csv;charset=utf-8;")
                }
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Journal CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadFile(`finance-${todayKey}.csv`, exportFinanceCsv(state), "text/csv;charset=utf-8;")
                }
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Finance CSV
              </Button>
              <input ref={importRef} type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
              <Button variant="outline" size="sm" onClick={() => importRef.current?.click()}>
                <Upload className="w-3.5 h-3.5 mr-1.5" /> Import JSON
              </Button>
            </div>
          </div>

          <div className="soft-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold">Manual Snapshots</h2>
                <p className="text-xs text-muted-foreground">Save up to 5 restore points in browser storage.</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleCreateSnapshot}>
                <Save className="w-3.5 h-3.5 mr-1.5" /> Create Backup
              </Button>
            </div>
            {backups.length === 0 ? (
              <p className="text-xs text-muted-foreground">No snapshots created yet.</p>
            ) : (
              <div className="space-y-2">
                {backups.map((b) => (
                  <div key={b.id} className="flex items-center justify-between p-2.5 rounded-lg border border-border text-xs">
                    <div>
                      <p className="font-medium text-foreground">{b.label}</p>
                      <p className="text-muted-foreground">{b.state.habits.length} habits · v{b.schemaVersion}</p>
                    </div>
                    <div className="flex gap-1.5">
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => handleRestoreSnapshot(b)}>
                        Restore
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          deleteBackupSnapshot(state.userId, b.id);
                          setBackups(loadBackups(state.userId));
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="soft-card p-5 border-destructive/30 space-y-4">
            <h2 className="font-display text-base font-semibold text-destructive">Delete Data</h2>
            <div className="flex flex-wrap gap-1.5">
              {(["entries", "habits", "goals", "journal", "finance", "focus", "gamification"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => toggleWipeKey(k)}
                  className={`px-2.5 py-1 rounded-full text-xs capitalize border ${
                    selectedWipes.includes(k)
                      ? "bg-destructive/10 border-destructive text-destructive"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={selectedWipes.length === 0}
                onClick={() => setWipeConfirmOpen(true)}
                className="text-destructive border-destructive/40"
              >
                Delete Selected Data
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setResetConfirmOpen(true)}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete All Personal Data
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={wipeConfirmOpen}
        onOpenChange={setWipeConfirmOpen}
        title="Delete selected data?"
        description={`This will permanently remove: ${selectedWipes.join(", ")}. Export a backup first if unsure.`}
        confirmLabel="Delete Selected"
        destructive
        onConfirm={() => {
          deleteSelectedData(selectedWipes);
          setSelectedWipes([]);
          toast.success("Selected data cleared");
        }}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        onOpenChange={setResetConfirmOpen}
        title="Delete all personal data?"
        description="This permanently erases all habits, entries, goals, journal entries, finances, badges, and settings from this browser."
        confirmLabel="Yes, Delete Everything"
        destructive
        onConfirm={() => {
          resetAllData();
          toast.success("All local data erased");
        }}
      />
    </Layout>
  );
};
