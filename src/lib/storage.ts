import type { AppState, BackupSnapshot, Category, Habit, HabitEntry, UserRegistryEntry } from "@/types";
import {
  CATEGORY_TEMPLATES,
  DEFAULT_FINANCE_CATEGORIES,
  DEFAULT_LEVELS,
  SCHEMA_VERSION,
  createDefaultDashboardLayout,
  createDefaultPreferences,
  createDefaultUserProfile,
  generateUserId,
} from "./defaults";
import { LEGACY_COLOR_INDEX_MAP } from "./colors";
import { getTodayKey } from "./schedule";

// Multi-user isolated storage keys
export const USERS_REGISTRY_KEY = "my-progress-users-v1.2";
export const ACTIVE_USER_KEY = "my-progress-active-user-v1.2";
export const USER_STATE_PREFIX = "my-progress-user-data-v1.2::";
export const USER_BACKUPS_PREFIX = "my-progress-backups-v1.2::";
export const USER_DRAFT_PREFIX = "my-progress-onboarding-draft-v1.2::";

// Previous single-user v1.2 key (migrated automatically into isolated user storage)
const PREV_V12_STORE_KEY = "my-progress-store-v1.2";
const PREV_V12_BACKUPS_KEY = "my-progress-backups";
const PREV_V12_DRAFT_KEY = "my-progress-onboarding-draft";

// Legacy v1.0 keys (never deleted automatically on migration)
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

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function getUserStateKey(userId: string): string {
  return `${USER_STATE_PREFIX}${userId}`;
}

export function getUserBackupsKey(userId: string): string {
  return `${USER_BACKUPS_PREFIX}${userId}`;
}

export function getUserDraftKey(userId: string): string {
  return `${USER_DRAFT_PREFIX}${userId}`;
}

export function hasCompletedValidOnboarding(state: AppState): boolean {
  return Boolean(
    state &&
      state.onboardingCompleted === true &&
      state.user &&
      typeof state.user.id === "string" &&
      state.user.id.trim().length > 0 &&
      typeof state.user.name === "string" &&
      state.user.name.trim().length > 0
  );
}

export function createEmptyState(
  userId?: string,
  userName = "",
  onboardingCompleted = false
): AppState {
  const now = new Date().toISOString();
  const id = userId || generateUserId();
  return {
    schemaVersion: SCHEMA_VERSION,
    userId: id,
    user: createDefaultUserProfile(id, userName),
    onboardingCompleted,
    preferences: createDefaultPreferences(),
    dashboardLayout: createDefaultDashboardLayout(),
    categories: CATEGORY_TEMPLATES.map((c) => ({ ...c, userId: id, createdAt: now })),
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

export function loadUserRegistry(): UserRegistryEntry[] {
  const list = safeParse<UserRegistryEntry[]>(localStorage.getItem(USERS_REGISTRY_KEY));
  return Array.isArray(list) ? list : [];
}

export function saveUserRegistry(registry: UserRegistryEntry[]): void {
  try {
    localStorage.setItem(USERS_REGISTRY_KEY, JSON.stringify(registry));
  } catch {
    // ignore quota error
  }
}

export function upsertUserRegistryEntry(state: AppState): void {
  const now = new Date().toISOString();
  const registry = loadUserRegistry();
  const existingIdx = registry.findIndex((u) => u.id === state.userId);
  const entry: UserRegistryEntry = {
    id: state.userId,
    name: state.user.name?.trim() || "",
    avatarDataUrl: state.user.avatarDataUrl,
    onboardingCompleted: hasCompletedValidOnboarding(state),
    createdAt: existingIdx >= 0 ? registry[existingIdx].createdAt : state.user.createdAt || now,
    lastActiveAt: now,
  };
  if (existingIdx >= 0) {
    registry[existingIdx] = entry;
  } else {
    registry.push(entry);
  }
  saveUserRegistry(registry);
}

export function getActiveUserId(): string | null {
  const raw = localStorage.getItem(ACTIVE_USER_KEY);
  return raw && raw.trim().length > 0 ? raw.trim() : null;
}

export function setActiveUserId(userId: string): void {
  localStorage.setItem(ACTIVE_USER_KEY, userId);
}

/**
 * Ensures any loaded state (including older backups/imports) has all required v1.2 fields
 * while preserving the exact userId & never injecting a fake user name.
 */
export function normalizeState(raw: Partial<AppState>, fallbackUserId?: string): AppState {
  const userId = raw.userId || raw.user?.id || fallbackUserId || generateUserId();
  const userName = typeof raw.user?.name === "string" ? raw.user.name : "";
  const base = createEmptyState(userId, userName, Boolean(raw.onboardingCompleted));
  const defaults = createDefaultPreferences();

  const normalized: AppState = {
    ...base,
    ...raw,
    schemaVersion: SCHEMA_VERSION,
    userId,
    user: {
      ...base.user,
      ...(raw.user || {}),
      id: userId,
      name: userName,
    },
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

  // Never consider onboarding complete without a valid non-empty user name
  if (normalized.onboardingCompleted && !normalized.user.name.trim()) {
    normalized.onboardingCompleted = false;
  }

  return normalized;
}

/**
 * Safely migrates legacy v1.0 localStorage records into an isolated user profile.
 * Existing users keep 100% of their habits, history, and username.
 * Legacy keys remain untouched as read-only backup.
 */
function migrateFromLegacyV1(): AppState | null {
  const legacyOnboarded = localStorage.getItem(LEGACY_ONBOARDED_KEY) === "true";
  const legacyHabits = safeParse<LegacyHabit[]>(localStorage.getItem(LEGACY_HABITS_KEY));
  const legacyData = safeParse<LegacyData>(localStorage.getItem(LEGACY_DATA_KEY));
  const legacyName = (localStorage.getItem(LEGACY_USERNAME_KEY) || "").trim();

  if (!legacyOnboarded && !legacyHabits?.length && !legacyData && !legacyName) {
    return null;
  }

  const userId = generateUserId();
  const now = new Date().toISOString();
  const todayKey = getTodayKey();
  // Only mark onboarding complete if v1.0 user explicitly finished onboarding AND has a valid name
  const validCompleted = legacyOnboarded && legacyName.length > 0;
  const state = createEmptyState(userId, legacyName, validCompleted);
  const defaultCategoryId =
    state.categories.find((c) => c.id === "cat-personal")?.id || state.categories[0]?.id || "general";

  const allLegacyDates = legacyData ? Object.keys(legacyData).sort() : [];
  const earliestDate = allLegacyDates[0] && allLegacyDates[0] < todayKey ? allLegacyDates[0] : todayKey;

  if (Array.isArray(legacyHabits)) {
    state.habits = legacyHabits.map((lh, idx): Habit => {
      const color = LEGACY_COLOR_INDEX_MAP[(lh.colorIndex ?? idx) % LEGACY_COLOR_INDEX_MAP.length];
      return {
        id: lh.id,
        userId,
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
          userId,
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
 * Loads the active user's isolated AppState.
 * Migration priority:
 *  1) Multi-user active profile (`my-progress-active-user-v1.2`)
 *  2) Existing single-user v1.2 store (`my-progress-store-v1.2`) -> migrated safely
 *  3) Legacy v1.0 store (`habit-tracker-*`) -> migrated safely
 *  4) Brand-new clean session -> fresh unique userId with `onboardingCompleted: false`
 */
export function loadState(): AppState {
  const activeId = getActiveUserId();
  if (activeId) {
    const stored = safeParse<Partial<AppState>>(localStorage.getItem(getUserStateKey(activeId)));
    if (stored) {
      return normalizeState(stored, activeId);
    }
  }

  // Upgrade previous single-user v1.2 store into isolated multi-user storage
  const prevV12 = safeParse<Partial<AppState>>(localStorage.getItem(PREV_V12_STORE_KEY));
  if (prevV12) {
    const migratedV12 = normalizeState(prevV12);
    saveState(migratedV12);
    setActiveUserId(migratedV12.userId);
    // Migrate previous backups if any
    const prevBackups = safeParse<BackupSnapshot[]>(localStorage.getItem(PREV_V12_BACKUPS_KEY));
    if (Array.isArray(prevBackups) && prevBackups.length > 0) {
      try {
        localStorage.setItem(getUserBackupsKey(migratedV12.userId), JSON.stringify(prevBackups));
      } catch {
        // ignore quota
      }
    }
    return migratedV12;
  }

  // Migrate legacy v1.0 store (preserves existing user's habits/history)
  const migratedLegacy = migrateFromLegacyV1();
  if (migratedLegacy) {
    saveState(migratedLegacy);
    setActiveUserId(migratedLegacy.userId);
    return migratedLegacy;
  }

  // Truly new user: fresh isolated profile with onboardingCompleted: false
  const fresh = createEmptyState(undefined, "", false);
  saveState(fresh);
  setActiveUserId(fresh.userId);
  return fresh;
}

export function saveState(state: AppState): { ok: boolean; error?: string } {
  try {
    const payload: AppState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(getUserStateKey(payload.userId), JSON.stringify(payload));
    upsertUserRegistryEntry(payload);
    return { ok: true };
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : "Failed to save data. Browser storage may be full.";
    return { ok: false, error: msg };
  }
}

export function createNewIsolatedUser(): AppState {
  const fresh = createEmptyState(undefined, "", false);
  saveState(fresh);
  setActiveUserId(fresh.userId);
  return fresh;
}

export function loadUserStateById(userId: string): AppState | null {
  const stored = safeParse<Partial<AppState>>(localStorage.getItem(getUserStateKey(userId)));
  if (!stored) return null;
  setActiveUserId(userId);
  return normalizeState(stored, userId);
}

export function deleteUserStorageById(userId: string): { nextActive: AppState } {
  localStorage.removeItem(getUserStateKey(userId));
  localStorage.removeItem(getUserBackupsKey(userId));
  localStorage.removeItem(getUserDraftKey(userId));

  const remaining = loadUserRegistry().filter((u) => u.id !== userId);
  saveUserRegistry(remaining);

  if (remaining.length > 0) {
    const fallback = loadUserStateById(remaining[0].id);
    if (fallback) return { nextActive: fallback };
  }

  // No users left -> clean brand-new user ready for onboarding
  localStorage.removeItem(ACTIVE_USER_KEY);
  const fresh = createNewIsolatedUser();
  return { nextActive: fresh };
}

export function loadBackups(userId: string): BackupSnapshot[] {
  return safeParse<BackupSnapshot[]>(localStorage.getItem(getUserBackupsKey(userId))) || [];
}

export function createBackupSnapshot(
  state: AppState,
  label?: string
): { ok: boolean; snapshot?: BackupSnapshot; error?: string } {
  try {
    const backups = loadBackups(state.userId);
    const snapshot: BackupSnapshot = {
      id: `backup-${Date.now()}`,
      label: label || `Backup ${new Date().toLocaleString()}`,
      createdAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      state: JSON.parse(JSON.stringify(state)) as AppState,
    };
    const next = [snapshot, ...backups].slice(0, 5);
    localStorage.setItem(getUserBackupsKey(state.userId), JSON.stringify(next));
    return { ok: true, snapshot };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save backup (storage quota exceeded).",
    };
  }
}

export function deleteBackupSnapshot(userId: string, id: string): void {
  const backups = loadBackups(userId).filter((b) => b.id !== id);
  localStorage.setItem(getUserBackupsKey(userId), JSON.stringify(backups));
}

export function clearAllStoredData(): void {
  const registry = loadUserRegistry();
  for (const u of registry) {
    localStorage.removeItem(getUserStateKey(u.id));
    localStorage.removeItem(getUserBackupsKey(u.id));
    localStorage.removeItem(getUserDraftKey(u.id));
  }
  localStorage.removeItem(USERS_REGISTRY_KEY);
  localStorage.removeItem(ACTIVE_USER_KEY);
  localStorage.removeItem(PREV_V12_STORE_KEY);
  localStorage.removeItem(PREV_V12_BACKUPS_KEY);
  localStorage.removeItem(PREV_V12_DRAFT_KEY);
  localStorage.removeItem(LEGACY_HABITS_KEY);
  localStorage.removeItem(LEGACY_DATA_KEY);
  localStorage.removeItem(LEGACY_ONBOARDED_KEY);
  localStorage.removeItem(LEGACY_USERNAME_KEY);
}

export function clearCurrentUserData(userId: string): AppState {
  localStorage.removeItem(getUserBackupsKey(userId));
  localStorage.removeItem(getUserDraftKey(userId));
  const fresh = createEmptyState(userId, "", false);
  saveState(fresh);
  return fresh;
}

export function saveOnboardingDraft(userId: string, draft: unknown): void {
  try {
    localStorage.setItem(getUserDraftKey(userId), JSON.stringify(draft));
  } catch {
    // ignore quota issues on draft
  }
}

export function loadOnboardingDraft<T>(userId: string): T | null {
  return safeParse<T>(localStorage.getItem(getUserDraftKey(userId)));
}

export function clearOnboardingDraft(userId: string): void {
  localStorage.removeItem(getUserDraftKey(userId));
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

export function validateImportPayload(
  raw: string,
  targetUserId?: string
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "Invalid JSON structure." };
    }
    if (!Array.isArray(parsed.habits) && !parsed.habitEntries && !parsed.user) {
      return { ok: false, error: "This file does not look like a My Progress backup." };
    }
    return { ok: true, state: normalizeState(parsed, targetUserId) };
  } catch {
    return { ok: false, error: "Could not parse JSON file." };
  }
}
