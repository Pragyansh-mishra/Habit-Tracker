export type TrackingType =
  | "boolean"
  | "numerical"
  | "duration"
  | "quantity"
  | "avoidance"
  | "rating";

export type EntryStatus = "completed" | "missed" | "skipped";

export type HabitStatus = "active" | "paused" | "archived";

export type ScheduleType =
  | "daily"
  | "weekdays"
  | "days_per_week"
  | "monthly_dates"
  | "interval";

export type GoalType =
  | "numerical"
  | "financial"
  | "duration"
  | "milestone"
  | "percentage";

export type GoalPriority = "low" | "medium" | "high";
export type GoalStatus = "active" | "completed" | "paused" | "archived";

export type BadgeRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type BadgeCategory =
  | "consistency"
  | "fitness"
  | "learning"
  | "personal"
  | "finance"
  | "special";

export type ThemeMode = "light" | "dark" | "system";
export type FontSizeOption = "small" | "normal" | "large";
export type DensityOption = "compact" | "comfortable";

export type DashboardWidgetType =
  | "daily_progress"
  | "todays_habits"
  | "weekly_progress"
  | "monthly_score"
  | "active_habits"
  | "current_streaks"
  | "goals"
  | "achievements"
  | "points_level"
  | "upcoming_reminders"
  | "calendar"
  | "journal"
  | "finance_summary";

export type OptionalModuleKey = "goals" | "badges" | "journal" | "finance" | "focus";

export interface PauseRange {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason?: string;
}

export interface HabitSchedule {
  type: ScheduleType;
  weekdays?: number[]; // 0 (Sun) - 6 (Sat)
  daysPerWeek?: number; // 1 - 7
  monthlyDates?: number[]; // 1 - 31
  intervalDays?: number; // every N days from startDate
  restDays?: number[]; // 0 (Sun) - 6 (Sat) explicitly marked as rest days
}

export interface HabitReminder {
  id: string;
  time: string; // HH:mm
  weekdays: number[]; // 0 - 6
  enabled: boolean;
  label?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  avatarDataUrl?: string;
  purpose: string;
  interests: string[];
  customInterest?: string;
  language: string;
  timezone: string;
  firstDayOfWeek: 0 | 1; // 0 = Sunday, 1 = Monday
  wakeUpTime: string; // HH:mm
  sleepTime: string; // HH:mm
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  icon: string;
  color: string;
  order: number;
  createdAt: string;
}

export interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  categoryId: string;
  icon: string;
  color: string;
  trackingType: TrackingType;
  target: number; // boolean/avoidance: 1; duration: minutes; rating: target score; numerical/quantity: number
  weeklyTarget?: number;
  monthlyTarget?: number;
  unit?: string;
  ratingMax?: number; // default 5 or 10
  allowExceedTarget: boolean;
  schedule: HabitSchedule;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  pausedRanges: PauseRange[];
  reminders: HabitReminder[];
  status: HabitStatus;
  order: number;
  linkedGoalIds: string[];
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
}

export interface HabitEntry {
  id: string;
  userId: string;
  habitId: string;
  dateKey: string; // YYYY-MM-DD
  status: EntryStatus;
  value: number; // numeric value, minutes for duration, 1/0 for boolean/avoidance, rating value
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalMilestone {
  id: string;
  title: string;
  targetValue?: number;
  completed: boolean;
  completedAt?: string;
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  description?: string;
  type: GoalType;
  categoryId: string;
  target: number;
  currentValue: number; // manual base value (or total if manual mode)
  unit?: string;
  deadline?: string; // YYYY-MM-DD
  priority: GoalPriority;
  status: GoalStatus;
  milestones: GoalMilestone[];
  linkedHabitIds: string[];
  // How linked habits contribute: 'sum' adds habit entry values, 'count' counts completed entries, 'none' manual only
  habitContributionMode: "none" | "count" | "sum";
  // Baseline entry keys or start date prevents historical double-counting
  countHabitsFromDate?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface JournalPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  dateKey: string;
  mood: "great" | "good" | "neutral" | "low" | "stressed";
  energy: number; // 1 - 5
  productivity: number; // 1 - 5
  tags: string[];
  photos: JournalPhoto[];
  createdAt: string;
  updatedAt: string;
}

export interface FinanceTransaction {
  id: string;
  userId: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  paymentMethod: string;
  dateKey: string;
  notes?: string;
  goalId?: string; // optional link to savings goal
  createdAt: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  target: number;
  currentAmount: number;
  deadline?: string;
  createdAt: string;
}

export interface GeneralReminder {
  id: string;
  userId: string;
  type: "daily_summary" | "weekly_summary" | "goal_deadline" | "custom";
  title: string;
  time: string; // HH:mm
  weekdays: number[];
  enabled: boolean;
  goalId?: string;
  lastTriggeredDate?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: "badge" | "reminder" | "goal" | "level" | "system";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  badgeId?: string;
}

export type BadgeConditionType =
  | "total_completions"
  | "streak_days"
  | "successful_days"
  | "category_completions"
  | "keyword_completions"
  | "duration_sessions"
  | "focus_sessions"
  | "journal_entries"
  | "early_completions"
  | "finance_entries"
  | "savings_total"
  | "income_entries"
  | "goals_completed"
  | "perfect_week"
  | "perfect_month"
  | "comeback"
  | "personal_best";

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  points: number;
  condition: {
    type: BadgeConditionType;
    threshold: number;
    keywords?: string[];
    categoryMatch?: string[];
  };
  isCustom?: boolean;
}

export interface UserBadge {
  badgeId: string;
  userId: string;
  unlockedAt: string;
  pinned: boolean;
  pointsAwarded: number;
  reason: string;
}

export interface PointsTransaction {
  id: string;
  userId: string;
  sourceKey: string; // deterministic key to prevent duplicate awards & enable reversal
  activity: string;
  points: number;
  dateKey: string;
  habitId?: string;
  goalId?: string;
  badgeId?: string;
  reason: string;
  createdAt: string;
}

export interface LevelDefinition {
  level: number;
  title: string;
  minPoints: number;
}

export interface FocusSession {
  id: string;
  userId: string;
  habitId?: string;
  durationMinutes: number;
  breakMinutes: number;
  type: "focus" | "break";
  dateKey: string;
  completedAt: string;
  notes?: string;
}

export interface DashboardWidgetConfig {
  id: string;
  type: DashboardWidgetType;
  visible: boolean;
  order: number;
}

export interface GamificationConfig {
  enabled: boolean;
  badgesEnabled: boolean;
  pointsEnabled: boolean;
  celebrationsEnabled: boolean;
  pointValues: {
    habitComplete: number;
    focusSession: number;
    perfectDayBonus: number;
    perfectWeekBonus: number;
    streak7Bonus: number;
    goalCompleteBonus: number;
  };
  earlyRiserThreshold: string; // HH:mm
}

export interface UserPreferences {
  theme: ThemeMode;
  accentColor: string; // key in ACCENT_PRESETS
  fontSize: FontSizeOption;
  density: DensityOption;
  currency: string;
  habitDefaults: {
    categoryId: string;
    trackingType: TrackingType;
    scheduleType: ScheduleType;
    reminderTime: string;
  };
  enabledModules: Record<OptionalModuleKey, boolean>;
  notifications: {
    enabled: boolean;
    dailySummary: boolean;
    dailySummaryTime: string;
    weeklySummary: boolean;
    weeklySummaryTime: string;
    goalDeadlines: boolean;
    quietHoursEnabled: boolean;
    quietHoursStart: string;
    quietHoursEnd: string;
  };
  gamification: GamificationConfig;
}

export interface AppState {
  schemaVersion: string;
  userId: string;
  user: UserProfile;
  onboardingCompleted: boolean;
  preferences: UserPreferences;
  dashboardLayout: DashboardWidgetConfig[];
  categories: Category[];
  habits: Habit[];
  habitEntries: Record<string, Record<string, HabitEntry>>; // dateKey -> habitId -> HabitEntry
  goals: Goal[];
  journalEntries: JournalEntry[];
  financeTransactions: FinanceTransaction[];
  financeCategories: {
    income: string[];
    expense: string[];
  };
  savingsGoals: SavingsGoal[];
  reminders: GeneralReminder[];
  notifications: AppNotification[];
  customBadges: BadgeDefinition[];
  userBadges: Record<string, UserBadge>;
  pointsLedger: PointsTransaction[];
  levels: LevelDefinition[];
  focusSessions: FocusSession[];
  badgeThresholdOverrides: Record<string, number>;
  lastUpdated: string;
}

export interface BackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  schemaVersion: string;
  state: AppState;
}

export interface UserRegistryEntry {
  id: string;
  name: string;
  avatarDataUrl?: string;
  onboardingCompleted: boolean;
  createdAt: string;
  lastActiveAt: string;
}
