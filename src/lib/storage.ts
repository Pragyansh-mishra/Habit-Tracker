import type { AppState, BackupSnapshot, Category, Habit, HabitEntry } from "@/types";
import {
  CATEGORY_TEMPLATES,
  DEFAULT_FINANCE_CATEGORIES,
  DEFAULT_LEVELS,
  DEFAULT_USER_ID,
  SCHEMA_VERSION,
  createDefaultDashboardLayout,
  createDefaultPreferences,
  createDefaultUserProfile,
} from "./defaults";
import { LEGACY_COLOR_INDEX_MAP } from "./colors";
import { getTodayKey } from "./schedule";

export const STORE_KEY = "my-progress-store-v1.2";
export const BACKUPS_KEY = "my-progress-backups";
export const ONBOARDING_DRAFT_KEY = "my-progress-onboarding-draft";

// Legacy v1 keys (never deleted automatically on migration)
const LEGACY_HABITS_KEY = "habit-tracker-habits";
const LEGACY_DATA_KEY = "habit-tracker-data";
const LEGACY_ONBOARDED_KEY = "habit-tracker-onboarded";
const LEGACY_USERNAME_KEY = "habit-tracker-username";

interface LegacyHabit {
  id: string;
  name: string;
  colorIndex?: number;
}

type LegacyData = Record<string, Record<string, boolean>>;

export function createEmptyState(userName = "", onboardingCompleted = false): AppState {
  const now = new Date().toISOString();
  const userId = DEFAULT_USER_ID;
  return {
    schemaVersion: SCHEMA_VERSION,
    userId,
    user: createDefaultUserProfile(userName),
    onboardingCompleted,
    preferences: createDefaultPreferences(),
    dashboardLayout: createDefaultDashboardLayout(),
    categories: CATEGORY_TEMPLATES.map((c) => ({ ...c, userId, createdAt: now })),
    habits: [],
    habitEntries: {},
    goals: [],
    journalEntries: [],
    financeTransactions: [],
    financeCategories: {
      income: [...DEFAULT_FINANCE_CATEGORIES.income],
      expense: [...DEFAULT_FINANCE_CATEGORIES.expense],
    },
    savingsGoals: [],
    reminders: [],
    notifications: [],
    customBadges: [],
    userBadges: {},
    pointsLedger: [],
    levels: DEFAULT_LEVELS.map((l) => ({ ...l })),
    focusSessions: [],
    badgeThresholdOverrides: {},
    lastUpdated: now,
  };
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

/**
 * Safely migrates legacy v1.0/v1.1 localStorage records into v1.2 AppState.
 * Preserves legacy keys untouched and keeps exact habit IDs & historical dates.
 */
function migrateFromLegacy(): AppState | null {
  const legacyOnboarded = localStorage.getItem(LEGACY_ONBOARDED_KEY) === "true";
  const legacyHabits = safeParse<LegacyHabit[]>(localStorage.getItem(LEGACY_HABITS_KEY));
  const legacyData = safeParse<LegacyData>(localStorage.getItem(LEGACY_DATA_KEY));
  const legacyName = localStorage.getItem(LEGACY_USERNAME_KEY) || "";

  if (!legacyOnboarded && !legacyHabits?.length && !legacyData && !legacyName) {
    return null;
  }

  const now = new Date().toISOString();
  const todayKey = getTodayKey();
  const state = createEmptyState(legacyName, legacyOnboarded);
  const defaultCategoryId = state.categories.find((c) => c.id === "cat-personal")?.id || state.categories[0]?.id || "general";

  // Earliest date in legacy data becomes habit startDate so past history displays cleanly
  const allLegacyDates = legacyData ? Object.keys(legacyData).sort() : [];
  const earliestDate = allLegacyDates[0] && allLegacyDates[0] < todayKey ? allLegacyDates[0] : todayKey;

  if (Array.isArray(legacyHabits)) {
    state.habits = legacyHabits.map((lh, idx): Habit => {
      const color = LEGACY_COLOR_INDEX_MAP[(lh.colorIndex ?? idx) % LEGACY_COLOR_INDEX_MAP.length];
      return {
        id: lh.id,
        userId: state.userId,
        name: lh.name,
        description: "",
        categoryId: defaultCategoryId,
        icon: "CheckCircle2",
        color,
        trackingType: "boolean",
        target: 1,
        unit: "",
        allowExceedTarget: false,
        schedule: { type: "daily", restDays: [] },
        startDate: earliestDate,
        pausedRanges: [],
        reminders: [],
        status: "active",
        order: idx,
        linkedGoalIds: [],
        createdAt: now,
        updatedAt: now,
      };
    });
  }

  if (legacyData && typeof legacyData === "object") {
    const entries: Record<string, Record<string, HabitEntry>> = {};
    for (const [dateKey, dayMap] of Object.entries(legacyData)) {
      if (!dayMap || typeof dayMap !== "object") continue;
      for (const [habitId, completed] of Object.entries(dayMap)) {
        if (!completed) continue;
        if (!entries[dateKey]) entries[dateKey] = {};
        entries[dateKey][habitId] = {
          id: `entry-${dateKey}-${habitId}`,
          userId: state.userId,
          habitId,
          dateKey,
          status: "completed",
          value: 1,
          createdAt: `${dateKey}T12:00:00.000Z`,
          updatedAt: now,
        };
      }
    }
    state.habitEntries = entries;
  }

  return state;
}

/**
 * Ensures any loaded state (including older backups/imports) has all required v1.2 fields.
 */
export function normalizeState(raw: Partial<AppState>): AppState {
  const base = createEmptyState(raw.user?.name || "", Boolean(raw.onboardingCompleted));
  const defaults = createDefaultPreferences();

  return {
    ...base,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    userId: raw.userId || base.userId,
    user: { ...base.user, ...(raw.user || {}) },
    preferences: {
      ...defaults,
      ...(raw.preferences || {}),
      habitDefaults: {
        ...defaults.habitDefaults,
        ...(raw.preferences?.habitDefaults || {}),
      },
      enabledModules: {
        ...defaults.enabledModules,
        ...(raw.preferences?.enabledModules || {}),
      },
      notifications: {
        ...defaults.notifications,
        ...(raw.preferences?.notifications || {}),
      },
      gamification: {
        ...defaults.gamification,
        ...(raw.preferences?.gamification || {}),
        pointValues: {
          ...defaults.gamification.pointValues,
          ...(raw.preferences?.gamification?.pointValues || {}),
        },
      },
    },
    dashboardLayout:
      Array.isArray(raw.dashboardLayout) && raw.dashboardLayout.length > 0
        ? raw.dashboardLayout
        : base.dashboardLayout,
    categories: Array.isArray(raw.categories) ? raw.categories : base.categories,
    habits: Array.isArray(raw.habits) ? raw.habits : [],
    habitEntries: raw.habitEntries && typeof raw.habitEntries === "object" ? raw.habitEntries : {},
    goals: Array.isArray(raw.goals) ? raw.goals : [],
    journalEntries: Array.isArray(raw.journalEntries) ? raw.journalEntries : [],
    financeTransactions: Array.isArray(raw.financeTransactions) ? raw.financeTransactions : [],
    financeCategories: {
      income: raw.financeCategories?.income || base.financeCategories.income,
      expense: raw.financeCategories?.expense || base.financeCategories.expense,
    },
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : [],
    reminders: Array.isArray(raw.reminders) ? raw.reminders : [],
    notifications: Array.isArray(raw.notifications) ? raw.notifications : [],
    customBadges: Array.isArray(raw.customBadges) ? raw.customBadges : [],
    userBadges: raw.userBadges && typeof raw.userBadges === "object" ? raw.userBadges : {},
    pointsLedger: Array.isArray(raw.pointsLedger) ? raw.pointsLedger : [],
    levels: Array.isArray(raw.levels) && raw.levels.length > 0 ? raw.levels : base.levels,
    focusSessions: Array.isArray(raw.focusSessions) ? raw.focusSessions : [],
    badgeThresholdOverrides: raw.badgeThresholdOverrides || {},
    lastUpdated: raw.lastUpdated || new Date().toISOString(),
  };
}

export function loadState(): AppState {
  const existing = safeParse<Partial<AppState>>(localStorage.getItem(STORE_KEY));
  if (existing) {
    return normalizeState(existing);
  }

  const migrated = migrateFromLegacy();
  if (migrated) {
    saveState(migrated);
    return migrated;
  }

  return createEmptyState("", false);
}

export function saveState(state: AppState): { ok: boolean; error?: string } {
  try {
    const payload: AppState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Failed to save data. Browser storage may be full.";
    return { ok: false, error: msg };
  }
}

export function loadBackups(): BackupSnapshot[] {
  return safeParse<BackupSnapshot[]>(localStorage.getItem(BACKUPS_KEY)) || [];
}

export function createBackupSnapshot(state: AppState, label?: string): { ok: boolean; snapshot?: BackupSnapshot; error?: string } {
  try {
    const backups = loadBackups();
    const snapshot: BackupSnapshot = {
      id: `backup-${Date.now()}`,
      label: label || `Backup ${new Date().toLocaleString()}`,
      createdAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      state: JSON.parse(JSON.stringify(state)) as AppState,
    };
    // Keep last 5 snapshots to protect localStorage quota
    const next = [snapshot, ...backups].slice(0, 5);
    localStorage.setItem(BACKUPS_KEY, JSON.stringify(next));
    return { ok: true, snapshot };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save backup (storage quota exceeded).",
    };
  }
}

export function deleteBackupSnapshot(id: string): void {
  const backups = loadBackups().filter((b) => b.id !== id);
  localStorage.setItem(BACKUPS_KEY, JSON.stringify(backups));
}

export function clearAllStoredData(): void {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(BACKUPS_KEY);
  localStorage.removeItem(ONBOARDING_DRAFT_KEY);
  localStorage.removeItem(LEGACY_HABITS_KEY);
  localStorage.removeItem(LEGACY_DATA_KEY);
  localStorage.removeItem(LEGACY_ONBOARDED_KEY);
  localStorage.removeItem(LEGACY_USERNAME_KEY);
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportHabitEntriesCsv(state: AppState): string {
  const habitMap = new Map<string, Habit>(state.habits.map((h) => [h.id, h]));
  const catMap = new Map<string, Category>(state.categories.map((c) => [c.id, c]));
  const headers = ["Date", "Habit", "Category", "Tracking Type", "Status", "Value", "Unit", "Target", "Notes"];
  const rows: string[] = [headers.join(",")];

  const dates = Object.keys(state.habitEntries).sort();
  for (const dateKey of dates) {
    const dayMap = state.habitEntries[dateKey];
    for (const [habitId, entry] of Object.entries(dayMap)) {
      const habit = habitMap.get(habitId);
      const cat = habit ? catMap.get(habit.categoryId) : undefined;
      rows.push(
        [
          dateKey,
          habit?.name || `Archived (${habitId})`,
          cat?.name || "Uncategorised",
          habit?.trackingType || "boolean",
          entry.status,
          entry.value,
          habit?.unit || "",
          habit?.target ?? "",
          entry.notes || "",
        ]
          .map(escapeCsvCell)
          .join(",")
      );
    }
  }
  return rows.join("\n");
}

export function exportFinanceCsv(state: AppState): string {
  const headers = ["Date", "Type", "Category", "Amount", "Currency", "Payment Method", "Notes"];
  const rows: string[] = [headers.join(",")];
  const sorted = [...state.financeTransactions].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  for (const tx of sorted) {
    rows.push(
      [
        tx.dateKey,
        tx.type,
        tx.category,
        tx.amount,
        state.preferences.currency,
        tx.paymentMethod,
        tx.notes || "",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return rows.join("\n");
}

export function exportJournalCsv(state: AppState): string {
  const headers = ["Date", "Title", "Mood", "Energy", "Productivity", "Tags", "Content"];
  const rows: string[] = [headers.join(",")];
  const sorted = [...state.journalEntries].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  for (const entry of sorted) {
    rows.push(
      [
        entry.dateKey,
        entry.title,
        entry.mood,
        entry.energy,
        entry.productivity,
        entry.tags.join("; "),
        entry.content,
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return rows.join("\n");
}

export function validateImportPayload(raw: string): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "Invalid JSON structure." };
    }
    if (!Array.isArray(parsed.habits) && !parsed.habitEntries && !parsed.user) {
      return { ok: false, error: "This file does not look like a My Progress backup." };
    }
    return { ok: true, state: normalizeState(parsed) };
  } catch {
    return { ok: false, error: "Could not parse JSON file." };
  }
}

export function saveOnboardingDraft(draft: unknown): void {
  try {
    localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore quota issues on draft
  }
}

export function loadOnboardingDraft<T>(): T | null {
  return safeParse<T>(localStorage.getItem(ONBOARDING_DRAFT_KEY));
}

export function clearOnboardingDraft(): void {
  localStorage.removeItem(ONBOARDING_DRAFT_KEY);
}
