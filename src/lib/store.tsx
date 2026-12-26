import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  AppState,
  BadgeDefinition,
  Category,
  DashboardWidgetConfig,
  EntryStatus,
  FinanceTransaction,
  FocusSession,
  GeneralReminder,
  Goal,
  Habit,
  HabitEntry,
  JournalEntry,
  LevelDefinition,
  SavingsGoal,
  UserPreferences,
  UserProfile,
  UserRegistryEntry,
} from "@/types";
import {
  clearAllStoredData,
  clearOnboardingDraft,
  createNewIsolatedUser,
  deleteUserStorageById,
  hasCompletedValidOnboarding,
  loadState,
  loadUserRegistry,
  loadUserStateById,
  saveState,
} from "./storage";
import { getLevelInfo, getTotalPoints, reconcileGamification } from "./gamification";
import { getTodayKey } from "./schedule";
import { getTodaysReminders, isInQuietHours, sendBrowserNotification } from "./reminders";
import { toast } from "sonner";

export interface OnboardingPayload {
  user: Partial<UserProfile>;
  categories: Category[];
  habits: Habit[];
  goals: Goal[];
  dashboardLayout: DashboardWidgetConfig[];
  theme: UserPreferences["theme"];
  currency?: string;
}

interface AppContextValue {
  state: AppState;
  users: UserRegistryEntry[];
  isOnboardingRequired: boolean;
  todayKey: string;
  totalPoints: number;
  levelInfo: ReturnType<typeof getLevelInfo>;
  celebrationQueue: BadgeDefinition[];
  dismissCelebration: () => void;

  // Multi-user profile management
  createNewUser: () => void;
  switchUser: (userId: string) => void;
  deleteUserProfile: (userId: string) => void;

  // Onboarding
  completeOnboarding: (payload: OnboardingPayload, preserveExisting?: boolean) => void;
  restartOnboardingSafely: () => void;

  // Profile & Preferences
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  updateDashboardLayout: (layout: DashboardWidgetConfig[]) => void;

  // Categories
  addCategory: (cat: Omit<Category, "id" | "userId" | "createdAt" | "order">) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  reorderCategories: (orderedIds: string[]) => void;

  // Habits
  addHabit: (habit: Omit<Habit, "id" | "userId" | "createdAt" | "updatedAt" | "order">) => Habit;
  updateHabit: (id: string, patch: Partial<Habit>) => void;
  archiveHabit: (id: string) => void;
  restoreHabit: (id: string) => void;
  pauseHabit: (id: string) => void;
  duplicateHabit: (id: string) => void;
  deleteHabitPermanently: (id: string, deleteEntries?: boolean) => void;
  reorderHabits: (orderedIds: string[]) => void;

  // Habit Entries
  setHabitEntry: (
    dateKey: string,
    habitId: string,
    status: EntryStatus,
    value?: number,
    notes?: string
  ) => void;
  clearHabitEntry: (dateKey: string, habitId: string) => void;

  // Goals
  addGoal: (goal: Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt">) => Goal;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;

  // Journal
  addJournalEntry: (entry: Omit<JournalEntry, "id" | "userId" | "createdAt" | "updatedAt">) => JournalEntry;
  updateJournalEntry: (id: string, patch: Partial<JournalEntry>) => void;
  deleteJournalEntry: (id: string) => void;

  // Finance
  addFinanceTransaction: (tx: Omit<FinanceTransaction, "id" | "userId" | "createdAt" | "updatedAt">) => void;
  updateFinanceTransaction: (id: string, patch: Partial<FinanceTransaction>) => void;
  deleteFinanceTransaction: (id: string) => void;
  addFinanceCategory: (type: "income" | "expense", name: string) => void;
  deleteFinanceCategory: (type: "income" | "expense", name: string) => void;
  addSavingsGoal: (goal: Omit<SavingsGoal, "id" | "createdAt">) => void;
  updateSavingsGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;

  // Badges & Levels
  togglePinBadge: (badgeId: string) => void;
  addCustomBadge: (badge: Omit<BadgeDefinition, "id" | "isCustom">) => void;
  deleteCustomBadge: (badgeId: string) => void;
  updateLevels: (levels: LevelDefinition[]) => void;
  updateBadgeThreshold: (badgeId: string, threshold: number) => void;

  // Reminders & Notifications
  addReminder: (r: Omit<GeneralReminder, "id" | "userId" | "createdAt">) => void;
  updateReminder: (id: string, patch: Partial<GeneralReminder>) => void;
  deleteReminder: (id: string) => void;
  markNotificationsRead: () => void;

  // Focus Sessions
  logFocusSession: (session: Omit<FocusSession, "id" | "userId" | "completedAt">) => void;
  deleteFocusSession: (id: string) => void;

  // Data Management
  replaceFullState: (next: AppState) => void;
  deleteSelectedData: (keys: Array<"entries" | "habits" | "goals" | "journal" | "finance" | "focus" | "gamification">) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    const loaded = loadState();
    const rec = reconcileGamification(loaded);
    const hydrated: AppState = {
      ...loaded,
      pointsLedger: rec.pointsLedger,
      userBadges: rec.userBadges,
    };
    // Development-only testing trigger: ?resetOnboarding=1 opens onboarding without deleting data
    if (import.meta.env.DEV && typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("resetOnboarding") === "1") {
        hydrated.onboardingCompleted = false;
        saveState(hydrated);
        params.delete("resetOnboarding");
        const nextUrl = `${window.location.pathname}${params.toString() ? `?${params.toString()}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
      }
    }
    return hydrated;
  });
  const [users, setUsers] = useState<UserRegistryEntry[]>(() => loadUserRegistry());
  const [celebrationQueue, setCelebrationQueue] = useState<BadgeDefinition[]>([]);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  const persist = useCallback((next: AppState) => {
    const res = saveState(next);
    if (!res.ok) {
      toast.error(res.error || "Storage error: changes may not persist.");
    }
    setUsers(loadUserRegistry());
  }, []);

  const commit = useCallback(
    (updater: (prev: AppState) => AppState, runGamification = true) => {
      setState((prev) => {
        const draft = updater(prev);
        let finalState: AppState = {
          ...draft,
          lastUpdated: new Date().toISOString(),
        };

        if (runGamification && finalState.preferences.gamification.enabled) {
          const rec = reconcileGamification(finalState);
          finalState = {
            ...finalState,
            pointsLedger: rec.pointsLedger,
            userBadges: rec.userBadges,
            notifications:
              rec.newNotifications.length > 0
                ? [...rec.newNotifications, ...finalState.notifications].slice(0, 60)
                : finalState.notifications,
          };
          if (
            rec.newlyUnlockedBadges.length > 0 &&
            finalState.preferences.gamification.celebrationsEnabled &&
            finalState.onboardingCompleted
          ) {
            queueMicrotask(() => {
              setCelebrationQueue((q) => [...q, ...rec.newlyUnlockedBadges]);
            });
          }
        }

        persist(finalState);
        return finalState;
      });
    },
    [persist]
  );

  // Subtle client-side reminder check every 30s
  useEffect(() => {
    if (!state.onboardingCompleted || !state.preferences.notifications.enabled) return;
    const interval = window.setInterval(() => {
      if (isInQuietHours(state)) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const dk = getTodayKey(state.user.timezone);
      const upcoming = getTodaysReminders(state);
      for (const item of upcoming) {
        const fireKey = `${dk}::${item.id}::${item.time}`;
        if (item.time === hhmm && !firedRemindersRef.current.has(fireKey)) {
          firedRemindersRef.current.add(fireKey);
          toast.info(`Reminder: ${item.title}`, { description: item.subtitle });
          sendBrowserNotification(item.title, item.subtitle);
        }
      }
    }, 30000);
    return () => window.clearInterval(interval);
  }, [state]);

  const todayKey = useMemo(() => getTodayKey(state.user.timezone), [state.user.timezone]);
  const totalPoints = useMemo(() => getTotalPoints(state), [state]);
  const levelInfo = useMemo(() => getLevelInfo(totalPoints, state.levels), [totalPoints, state.levels]);
  const isOnboardingRequired = useMemo(() => !hasCompletedValidOnboarding(state), [state]);

  const dismissCelebration = useCallback(() => {
    setCelebrationQueue((q) => q.slice(1));
  }, []);

  const createNewUser = useCallback(() => {
    const fresh = createNewIsolatedUser();
    setState(fresh);
    setUsers(loadUserRegistry());
    setCelebrationQueue([]);
    firedRemindersRef.current.clear();
  }, []);

  const switchUser = useCallback((userId: string) => {
    const loaded = loadUserStateById(userId);
    if (!loaded) {
      toast.error("Could not load the selected profile.");
      return;
    }
    const rec = reconcileGamification(loaded);
    const hydrated: AppState = {
      ...loaded,
      pointsLedger: rec.pointsLedger,
      userBadges: rec.userBadges,
    };
    setState(hydrated);
    setUsers(loadUserRegistry());
    setCelebrationQueue([]);
    firedRemindersRef.current.clear();
  }, []);

  const deleteUserProfile = useCallback((userId: string) => {
    const { nextActive } = deleteUserStorageById(userId);
    setState(nextActive);
    setUsers(loadUserRegistry());
    setCelebrationQueue([]);
    firedRemindersRef.current.clear();
  }, []);

  const completeOnboarding = useCallback(
    (payload: OnboardingPayload, preserveExisting = true) => {
      commit((prev) => {
        const now = new Date().toISOString();
        const mergedCategories =
          payload.categories.length > 0
            ? payload.categories.map((c, i) => ({ ...c, order: i }))
            : prev.categories;

        // If restarting onboarding, keep existing habits & history intact while merging new ones
        const existingHabitIds = new Set(prev.habits.map((h) => h.id));
        const newHabits = preserveExisting
          ? [
              ...prev.habits,
              ...payload.habits
                .filter((h) => !existingHabitIds.has(h.id))
                .map((h, i) => ({ ...h, order: prev.habits.length + i })),
            ]
          : payload.habits.map((h, i) => ({ ...h, order: i }));

        const existingGoalIds = new Set(prev.goals.map((g) => g.id));
        const newGoals = preserveExisting
          ? [...prev.goals, ...payload.goals.filter((g) => !existingGoalIds.has(g.id))]
          : payload.goals;

        return {
          ...prev,
          user: {
            ...prev.user,
            ...payload.user,
            updatedAt: now,
          },
          onboardingCompleted: true,
          categories: mergedCategories,
          habits: newHabits,
          goals: newGoals,
          dashboardLayout:
            payload.dashboardLayout.length > 0 ? payload.dashboardLayout : prev.dashboardLayout,
          preferences: {
            ...prev.preferences,
            theme: payload.theme,
            currency: payload.currency || prev.preferences.currency,
          },
        };
      });
    },
    [commit]
  );

  const restartOnboardingSafely = useCallback(() => {
    // NEVER deletes existing records — clears only stale draft so wizard loads current user state
    clearOnboardingDraft(state.userId);
    commit((prev) => ({ ...prev, onboardingCompleted: false }), false);
  }, [commit, state.userId]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      commit(
        (prev) => ({
          ...prev,
          user: { ...prev.user, ...patch, updatedAt: new Date().toISOString() },
        }),
        false
      );
    },
    [commit]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      commit(
        (prev) => ({
          ...prev,
          preferences: {
            ...prev.preferences,
            ...patch,
            habitDefaults: { ...prev.preferences.habitDefaults, ...(patch.habitDefaults || {}) },
            enabledModules: { ...prev.preferences.enabledModules, ...(patch.enabledModules || {}) },
            notifications: { ...prev.preferences.notifications, ...(patch.notifications || {}) },
            gamification: {
              ...prev.preferences.gamification,
              ...(patch.gamification || {}),
              pointValues: {
                ...prev.preferences.gamification.pointValues,
                ...(patch.gamification?.pointValues || {}),
              },
            },
          },
        }),
        true
      );
    },
    [commit]
  );

  const updateDashboardLayout = useCallback(
    (layout: DashboardWidgetConfig[]) => {
      commit((prev) => ({ ...prev, dashboardLayout: layout }), false);
    },
    [commit]
  );

  // Categories
  const addCategory = useCallback(
    (cat: Omit<Category, "id" | "userId" | "createdAt" | "order">): Category => {
      const created: Category = {
        ...cat,
        id: makeId("cat"),
        userId: state.userId,
        order: state.categories.length,
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, categories: [...prev.categories, created] }), false);
      return created;
    },
    [commit, state.categories.length, state.userId]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>) => {
      commit(
        (prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }),
        false
      );
    },
    [commit]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      commit((prev) => {
        const remaining = prev.categories.filter((c) => c.id !== id);
        const fallbackId = remaining[0]?.id || "";
        return {
          ...prev,
          categories: remaining,
          habits: prev.habits.map((h) => (h.categoryId === id ? { ...h, categoryId: fallbackId } : h)),
          goals: prev.goals.map((g) => (g.categoryId === id ? { ...g, categoryId: fallbackId } : g)),
        };
      }, false);
    },
    [commit]
  );

  const reorderCategories = useCallback(
    (orderedIds: string[]) => {
      commit((prev) => {
        const map = new Map(prev.categories.map((c) => [c.id, c]));
        const next = orderedIds
          .map((id, i) => {
            const item = map.get(id);
            return item ? { ...item, order: i } : null;
          })
          .filter(Boolean) as Category[];
        return { ...prev, categories: next };
      }, false);
    },
    [commit]
  );

  // Habits
  const addHabit = useCallback(
    (habit: Omit<Habit, "id" | "userId" | "createdAt" | "updatedAt" | "order">): Habit => {
      const now = new Date().toISOString();
      const created: Habit = {
        ...habit,
        id: makeId("habit"),
        userId: state.userId,
        order: state.habits.length,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, habits: [...prev.habits, created] }));
      return created;
    },
    [commit, state.habits.length, state.userId]
  );

  const updateHabit = useCallback(
    (id: string, patch: Partial<Habit>) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id ? { ...h, ...patch, updatedAt: new Date().toISOString() } : h
        ),
      }));
    },
    [commit]
  );

  const archiveHabit = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id
            ? {
                ...h,
                status: "archived",
                archivedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }
            : h
        ),
      }));
    },
    [commit]
  );

  const restoreHabit = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id
            ? {
                ...h,
                status: "active",
                archivedAt: undefined,
                updatedAt: new Date().toISOString(),
              }
            : h
        ),
      }));
    },
    [commit]
  );

  const pauseHabit = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === id
            ? {
                ...h,
                status: h.status === "paused" ? "active" : "paused",
                updatedAt: new Date().toISOString(),
              }
            : h
        ),
      }));
    },
    [commit]
  );

  const duplicateHabit = useCallback(
    (id: string) => {
      commit((prev) => {
        const src = prev.habits.find((h) => h.id === id);
        if (!src) return prev;
        const now = new Date().toISOString();
        const copy: Habit = {
          ...src,
          id: makeId("habit"),
          name: `${src.name} (Copy)`,
          status: "active",
          archivedAt: undefined,
          order: prev.habits.length,
          createdAt: now,
          updatedAt: now,
        };
        return { ...prev, habits: [...prev.habits, copy] };
      }, false);
    },
    [commit]
  );

  const deleteHabitPermanently = useCallback(
    (id: string, deleteEntries = false) => {
      commit((prev) => {
        let nextEntries = prev.habitEntries;
        if (deleteEntries) {
          nextEntries = {};
          for (const [dk, dm] of Object.entries(prev.habitEntries)) {
            const copy = { ...dm };
            delete copy[id];
            if (Object.keys(copy).length > 0) nextEntries[dk] = copy;
          }
        }
        return {
          ...prev,
          habits: prev.habits.filter((h) => h.id !== id),
          habitEntries: nextEntries,
          goals: prev.goals.map((g) => ({
            ...g,
            linkedHabitIds: g.linkedHabitIds.filter((hid) => hid !== id),
          })),
        };
      });
    },
    [commit]
  );

  const reorderHabits = useCallback(
    (orderedIds: string[]) => {
      commit((prev) => {
        const map = new Map(prev.habits.map((h) => [h.id, h]));
        const reordered = orderedIds
          .map((id, idx) => {
            const h = map.get(id);
            return h ? { ...h, order: idx } : null;
          })
          .filter(Boolean) as Habit[];
        const remaining = prev.habits.filter((h) => !orderedIds.includes(h.id));
        return { ...prev, habits: [...reordered, ...remaining] };
      }, false);
    },
    [commit]
  );

  // Entries
  const setHabitEntry = useCallback(
    (dateKey: string, habitId: string, status: EntryStatus, value = 1, notes?: string) => {
      commit((prev) => {
        const now = new Date().toISOString();
        const existing = prev.habitEntries[dateKey]?.[habitId];
        const entry: HabitEntry = {
          id: existing?.id || `entry-${dateKey}-${habitId}`,
          userId: prev.userId,
          habitId,
          dateKey,
          status,
          value,
          notes: notes !== undefined ? notes : existing?.notes,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };
        return {
          ...prev,
          habitEntries: {
            ...prev.habitEntries,
            [dateKey]: {
              ...(prev.habitEntries[dateKey] || {}),
              [habitId]: entry,
            },
          },
        };
      });
    },
    [commit]
  );

  const clearHabitEntry = useCallback(
    (dateKey: string, habitId: string) => {
      commit((prev) => {
        if (!prev.habitEntries[dateKey]?.[habitId]) return prev;
        const dayCopy = { ...prev.habitEntries[dateKey] };
        delete dayCopy[habitId];
        const nextAll = { ...prev.habitEntries };
        if (Object.keys(dayCopy).length === 0) {
          delete nextAll[dateKey];
        } else {
          nextAll[dateKey] = dayCopy;
        }
        return { ...prev, habitEntries: nextAll };
      });
    },
    [commit]
  );

  // Goals
  const addGoal = useCallback(
    (goal: Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt">): Goal => {
      const now = new Date().toISOString();
      const created: Goal = {
        ...goal,
        id: makeId("goal"),
        userId: state.userId,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, goals: [...prev.goals, created] }));
      return created;
    },
    [commit, state.userId]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Goal>) => {
      commit((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => {
          if (g.id !== id) return g;
          const next = { ...g, ...patch, updatedAt: new Date().toISOString() };
          if (patch.status === "completed" && !next.completedAt) {
            next.completedAt = new Date().toISOString();
          }
          return next;
        }),
      }));
    },
    [commit]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
        habits: prev.habits.map((h) => ({
          ...h,
          linkedGoalIds: (h.linkedGoalIds || []).filter((gid) => gid !== id),
        })),
      }));
    },
    [commit]
  );

  // Journal
  const addJournalEntry = useCallback(
    (entry: Omit<JournalEntry, "id" | "userId" | "createdAt" | "updatedAt">): JournalEntry => {
      const now = new Date().toISOString();
      const created: JournalEntry = {
        ...entry,
        id: makeId("journal"),
        userId: state.userId,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => ({ ...prev, journalEntries: [created, ...prev.journalEntries] }));
      return created;
    },
    [commit, state.userId]
  );

  const updateJournalEntry = useCallback(
    (id: string, patch: Partial<JournalEntry>) => {
      commit((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.map((j) =>
          j.id === id ? { ...j, ...patch, updatedAt: new Date().toISOString() } : j
        ),
      }), false);
    },
    [commit]
  );

  const deleteJournalEntry = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        journalEntries: prev.journalEntries.filter((j) => j.id !== id),
      }));
    },
    [commit]
  );

  // Finance
  const addFinanceTransaction = useCallback(
    (tx: Omit<FinanceTransaction, "id" | "userId" | "createdAt" | "updatedAt">) => {
      commit((prev) => {
        const now = new Date().toISOString();
        const created: FinanceTransaction = {
          ...tx,
          id: makeId("tx"),
          userId: prev.userId,
          createdAt: now,
          updatedAt: now,
        };
        const updatedGoals = tx.goalId
          ? prev.savingsGoals.map((g) =>
              g.id === tx.goalId
                ? {
                    ...g,
                    currentAmount: Math.max(0, g.currentAmount + tx.amount),
                  }
                : g
            )
          : prev.savingsGoals;
        return {
          ...prev,
          financeTransactions: [created, ...prev.financeTransactions],
          savingsGoals: updatedGoals,
        };
      });
    },
    [commit]
  );

  const updateFinanceTransaction = useCallback(
    (id: string, patch: Partial<FinanceTransaction>) => {
      commit((prev) => ({
        ...prev,
        financeTransactions: prev.financeTransactions.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        ),
      }));
    },
    [commit]
  );

  const deleteFinanceTransaction = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        financeTransactions: prev.financeTransactions.filter((t) => t.id !== id),
      }));
    },
    [commit]
  );

  const addFinanceCategory = useCallback(
    (type: "income" | "expense", name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      commit((prev) => {
        if (prev.financeCategories[type].includes(trimmed)) return prev;
        return {
          ...prev,
          financeCategories: {
            ...prev.financeCategories,
            [type]: [...prev.financeCategories[type], trimmed],
          },
        };
      }, false);
    },
    [commit]
  );

  const deleteFinanceCategory = useCallback(
    (type: "income" | "expense", name: string) => {
      commit((prev) => ({
        ...prev,
        financeCategories: {
          ...prev.financeCategories,
          [type]: prev.financeCategories[type].filter((c) => c !== name),
        },
      }), false);
    },
    [commit]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, "id" | "createdAt">) => {
      commit((prev) => ({
        ...prev,
        savingsGoals: [
          ...prev.savingsGoals,
          { ...goal, id: makeId("sgoal"), createdAt: new Date().toISOString() },
        ],
      }));
    },
    [commit]
  );

  const updateSavingsGoal = useCallback(
    (id: string, patch: Partial<SavingsGoal>) => {
      commit((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
      }));
    },
    [commit]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
      }));
    },
    [commit]
  );

  // Badges & levels
  const togglePinBadge = useCallback(
    (badgeId: string) => {
      commit((prev) => {
        const cur = prev.userBadges[badgeId];
        if (!cur) return prev;
        return {
          ...prev,
          userBadges: {
            ...prev.userBadges,
            [badgeId]: { ...cur, pinned: !cur.pinned },
          },
        };
      }, false);
    },
    [commit]
  );

  const addCustomBadge = useCallback(
    (badge: Omit<BadgeDefinition, "id" | "isCustom">) => {
      commit((prev) => ({
        ...prev,
        customBadges: [
          ...prev.customBadges,
          { ...badge, id: makeId("badge-custom"), isCustom: true },
        ],
      }));
    },
    [commit]
  );

  const deleteCustomBadge = useCallback(
    (badgeId: string) => {
      commit((prev) => {
        const nextUserBadges = { ...prev.userBadges };
        delete nextUserBadges[badgeId];
        return {
          ...prev,
          customBadges: prev.customBadges.filter((b) => b.id !== badgeId),
          userBadges: nextUserBadges,
        };
      });
    },
    [commit]
  );

  const updateLevels = useCallback(
    (levels: LevelDefinition[]) => {
      commit(
        (prev) => ({
          ...prev,
          levels: [...levels].sort((a, b) => a.minPoints - b.minPoints),
        }),
        false
      );
    },
    [commit]
  );

  const updateBadgeThreshold = useCallback(
    (badgeId: string, threshold: number) => {
      commit((prev) => ({
        ...prev,
        badgeThresholdOverrides: {
          ...prev.badgeThresholdOverrides,
          [badgeId]: Math.max(1, Math.round(threshold)),
        },
      }));
    },
    [commit]
  );

  // Reminders & Notifications
  const addReminder = useCallback(
    (r: Omit<GeneralReminder, "id" | "userId" | "createdAt">) => {
      commit(
        (prev) => ({
          ...prev,
          reminders: [
            ...prev.reminders,
            { ...r, id: makeId("rem"), userId: prev.userId, createdAt: new Date().toISOString() },
          ],
        }),
        false
      );
    },
    [commit]
  );

  const updateReminder = useCallback(
    (id: string, patch: Partial<GeneralReminder>) => {
      commit(
        (prev) => ({
          ...prev,
          reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        }),
        false
      );
    },
    [commit]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      commit(
        (prev) => ({
          ...prev,
          reminders: prev.reminders.filter((r) => r.id !== id),
        }),
        false
      );
    },
    [commit]
  );

  const markNotificationsRead = useCallback(() => {
    commit(
      (prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }),
      false
    );
  }, [commit]);

  // Focus Sessions
  const logFocusSession = useCallback(
    (session: Omit<FocusSession, "id" | "userId" | "completedAt">) => {
      commit((prev) => ({
        ...prev,
        focusSessions: [
          {
            ...session,
            id: makeId("focus"),
            userId: prev.userId,
            completedAt: new Date().toISOString(),
          },
          ...prev.focusSessions,
        ],
      }));
    },
    [commit]
  );

  const deleteFocusSession = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        focusSessions: prev.focusSessions.filter((f) => f.id !== id),
      }));
    },
    [commit]
  );

  // Data Management
  const replaceFullState = useCallback(
    (next: AppState) => {
      commit(() => next, true);
    },
    [commit]
  );

  const deleteSelectedData = useCallback(
    (
      keys: Array<"entries" | "habits" | "goals" | "journal" | "finance" | "focus" | "gamification">
    ) => {
      commit((prev) => {
        const next = { ...prev };
        if (keys.includes("entries")) next.habitEntries = {};
        if (keys.includes("habits")) {
          next.habits = [];
          next.habitEntries = {};
        }
        if (keys.includes("goals")) next.goals = [];
        if (keys.includes("journal")) next.journalEntries = [];
        if (keys.includes("finance")) {
          next.financeTransactions = [];
          next.savingsGoals = [];
        }
        if (keys.includes("focus")) next.focusSessions = [];
        if (keys.includes("gamification")) {
          next.pointsLedger = [];
          next.userBadges = {};
        }
        return next;
      }, !keys.includes("gamification"));
    },
    [commit]
  );

  const resetAllData = useCallback(() => {
    clearAllStoredData();
    const fresh = createNewIsolatedUser();
    setState(fresh);
    setUsers(loadUserRegistry());
    setCelebrationQueue([]);
    firedRemindersRef.current.clear();
  }, []);

  const value: AppContextValue = {
    state,
    users,
    isOnboardingRequired,
    todayKey,
    totalPoints,
    levelInfo,
    celebrationQueue,
    dismissCelebration,
    createNewUser,
    switchUser,
    deleteUserProfile,
    completeOnboarding,
    restartOnboardingSafely,
    updateProfile,
    updatePreferences,
    updateDashboardLayout,
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    addHabit,
    updateHabit,
    archiveHabit,
    restoreHabit,
    pauseHabit,
    duplicateHabit,
    deleteHabitPermanently,
    reorderHabits,
    setHabitEntry,
    clearHabitEntry,
    addGoal,
    updateGoal,
    deleteGoal,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    addFinanceTransaction,
    updateFinanceTransaction,
    deleteFinanceTransaction,
    addFinanceCategory,
    deleteFinanceCategory,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    togglePinBadge,
    addCustomBadge,
    deleteCustomBadge,
    updateLevels,
    updateBadgeThreshold,
    addReminder,
    updateReminder,
    deleteReminder,
    markNotificationsRead,
    logFocusSession,
    deleteFocusSession,
    replaceFullState,
    deleteSelectedData,
    resetAllData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppProvider");
  return ctx;
}
