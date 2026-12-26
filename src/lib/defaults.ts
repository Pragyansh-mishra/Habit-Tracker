import type {
  BadgeDefinition,
  Category,
  DashboardWidgetConfig,
  DashboardWidgetType,
  LevelDefinition,
  TrackingType,
  UserPreferences,
  UserProfile,
} from "@/types";

export const SCHEMA_VERSION = "1.2.0";

export function generateUserId(): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `user-${Date.now()}-${rand}`;
}

export const INTEREST_OPTIONS = [
  "Career",
  "Academics",
  "Fitness",
  "Health",
  "Productivity",
  "Finance",
  "Reading",
  "Creativity",
  "Personal Development",
];

export const PURPOSE_OPTIONS = [
  "Build consistent daily routines",
  "Excel in studies or career",
  "Improve fitness and health",
  "Manage personal goals & finances",
  "Track reading, writing & creative work",
  "All-in-one life management",
];

export const LANGUAGE_OPTIONS = [
  { code: "en", label: "English" },
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "ja", label: "Japanese" },
  { code: "pt", label: "Portuguese" },
];

export const CURRENCY_OPTIONS = [
  { code: "INR", symbol: "₹", label: "INR (₹)" },
  { code: "USD", symbol: "$", label: "USD ($)" },
  { code: "EUR", symbol: "€", label: "EUR (€)" },
  { code: "GBP", symbol: "£", label: "GBP (£)" },
  { code: "JPY", symbol: "¥", label: "JPY (¥)" },
  { code: "CAD", symbol: "CA$", label: "CAD (CA$)" },
  { code: "AUD", symbol: "A$", label: "AUD (A$)" },
];

export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
];

export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getCurrencySymbol(code: string): string {
  return CURRENCY_OPTIONS.find((c) => c.code === code)?.symbol || code;
}

export function createDefaultUserProfile(userId: string, name = ""): UserProfile {
  const now = new Date().toISOString();
  return {
    id: userId,
    name: name.trim(),
    purpose: "",
    interests: [],
    language: "en",
    timezone: getLocalTimezone(),
    firstDayOfWeek: 1,
    wakeUpTime: "",
    sleepTime: "",
    createdAt: now,
    updatedAt: now,
  };
}

export const CATEGORY_TEMPLATES: Omit<Category, "userId" | "createdAt">[] = [
  { id: "cat-career", name: "Career", icon: "Briefcase", color: "#4F7CAC", order: 0 },
  { id: "cat-academics", name: "Academics", icon: "GraduationCap", color: "#6366F1", order: 1 },
  { id: "cat-fitness", name: "Fitness", icon: "Dumbbell", color: "#D06C5A", order: 2 },
  { id: "cat-health", name: "Health", icon: "Heart", color: "#2A9D8F", order: 3 },
  { id: "cat-finance", name: "Finance", icon: "Wallet", color: "#D98A2B", order: 4 },
  { id: "cat-reading", name: "Reading", icon: "BookOpen", color: "#5F8D6E", order: 5 },
  { id: "cat-creativity", name: "Creativity", icon: "Palette", color: "#C85A7C", order: 6 },
  { id: "cat-personal", name: "Personal Development", icon: "Sparkles", color: "#8B5CF6", order: 7 },
  { id: "cat-lifestyle", name: "Lifestyle", icon: "Home", color: "#6B7280", order: 8 },
];

export interface HabitTemplate {
  name: string;
  description: string;
  categoryId: string;
  icon: string;
  color: string;
  trackingType: TrackingType;
  target: number;
  unit?: string;
  ratingMax?: number;
}

export const HABIT_TEMPLATES: HabitTemplate[] = [
  {
    name: "Morning Walk or Run",
    description: "Get moving outside to start the day",
    categoryId: "cat-fitness",
    icon: "Footprints",
    color: "#D06C5A",
    trackingType: "quantity",
    target: 5,
    unit: "km",
  },
  {
    name: "Strength Workout",
    description: "Resistance or bodyweight training session",
    categoryId: "cat-fitness",
    icon: "Dumbbell",
    color: "#D06C5A",
    trackingType: "duration",
    target: 45,
    unit: "min",
  },
  {
    name: "Focused Coding",
    description: "Deep work on software or problem solving",
    categoryId: "cat-career",
    icon: "Code2",
    color: "#4F7CAC",
    trackingType: "duration",
    target: 60,
    unit: "min",
  },
  {
    name: "Solve Practice Problems",
    description: "Daily algorithmic or study questions",
    categoryId: "cat-academics",
    icon: "Brain",
    color: "#6366F1",
    trackingType: "numerical",
    target: 2,
    unit: "problems",
  },
  {
    name: "Read Non-Fiction",
    description: "Daily reading habit",
    categoryId: "cat-reading",
    icon: "BookOpen",
    color: "#5F8D6E",
    trackingType: "quantity",
    target: 20,
    unit: "pages",
  },
  {
    name: "Drink Water",
    description: "Stay hydrated throughout the day",
    categoryId: "cat-health",
    icon: "Droplets",
    color: "#0891B2",
    trackingType: "quantity",
    target: 8,
    unit: "glasses",
  },
  {
    name: "Mindful Meditation",
    description: "Quiet breathing and reflection",
    categoryId: "cat-personal",
    icon: "Leaf",
    color: "#2A9D8F",
    trackingType: "duration",
    target: 15,
    unit: "min",
  },
  {
    name: "No Doomscrolling",
    description: "Avoid mindless social media scrolling",
    categoryId: "cat-lifestyle",
    icon: "ShieldCheck",
    color: "#8B5CF6",
    trackingType: "avoidance",
    target: 1,
  },
  {
    name: "Evening Reflection",
    description: "Rate day quality and write notes",
    categoryId: "cat-personal",
    icon: "PenTool",
    color: "#8B5CF6",
    trackingType: "rating",
    target: 4,
    ratingMax: 5,
  },
  {
    name: "Track Daily Expenses",
    description: "Log income and spending for the day",
    categoryId: "cat-finance",
    icon: "Wallet",
    color: "#D98A2B",
    trackingType: "boolean",
    target: 1,
  },
  {
    name: "Sleep 8 Hours",
    description: "Prioritise restful sleep",
    categoryId: "cat-health",
    icon: "Moon",
    color: "#4F7CAC",
    trackingType: "duration",
    target: 480,
    unit: "min",
  },
  {
    name: "Creative Writing",
    description: "Journal, poetry, or creative draft",
    categoryId: "cat-creativity",
    icon: "Palette",
    color: "#C85A7C",
    trackingType: "boolean",
    target: 1,
  },
];

export const DEFAULT_DASHBOARD_WIDGETS: {
  type: DashboardWidgetType;
  label: string;
  description: string;
  defaultVisible: boolean;
}[] = [
  { type: "daily_progress", label: "Daily Progress", description: "Completed, pending, streak & today's rate", defaultVisible: true },
  { type: "todays_habits", label: "Today's Habits", description: "Interactive list of today's scheduled habits", defaultVisible: true },
  { type: "weekly_progress", label: "Weekly Progress", description: "7-day consistency snapshot", defaultVisible: true },
  { type: "goals", label: "Active Goals", description: "Progress bars for your current goals", defaultVisible: true },
  { type: "achievements", label: "My Achievements", description: "Recently unlocked badges and totals", defaultVisible: true },
  { type: "points_level", label: "Points & Level", description: "XP progress toward next level", defaultVisible: true },
  { type: "monthly_score", label: "Monthly Score", description: "Current month completion ring", defaultVisible: false },
  { type: "active_habits", label: "Active Habits Overview", description: "Quick count by category", defaultVisible: false },
  { type: "current_streaks", label: "Current Streaks", description: "Top active habit streaks", defaultVisible: false },
  { type: "upcoming_reminders", label: "Upcoming Reminders", description: "Reminders scheduled for today", defaultVisible: false },
  { type: "calendar", label: "Mini Calendar", description: "Quick month completion overview", defaultVisible: false },
  { type: "journal", label: "Journal Snapshot", description: "Latest mood & reflection entry", defaultVisible: false },
  { type: "finance_summary", label: "Finance Summary", description: "Current month income, expense & savings", defaultVisible: false },
];

export function createDefaultDashboardLayout(): DashboardWidgetConfig[] {
  return DEFAULT_DASHBOARD_WIDGETS.map((w, idx) => ({
    id: `widget-${w.type}`,
    type: w.type,
    visible: w.defaultVisible,
    order: idx,
  }));
}

export const DEFAULT_LEVELS: LevelDefinition[] = [
  { level: 1, title: "Beginner", minPoints: 0 },
  { level: 2, title: "Explorer", minPoints: 150 },
  { level: 3, title: "Consistent", minPoints: 400 },
  { level: 4, title: "Disciplined", minPoints: 800 },
  { level: 5, title: "Achiever", minPoints: 1400 },
  { level: 6, title: "Dedicated", minPoints: 2200 },
  { level: 7, title: "Elite", minPoints: 3300 },
  { level: 8, title: "Master", minPoints: 4800 },
  { level: 9, title: "Grandmaster", minPoints: 6800 },
  { level: 10, title: "Legend", minPoints: 9500 },
];

export const DEFAULT_FINANCE_CATEGORIES = {
  income: ["Salary", "Freelance", "Business", "Investment", "Allowance", "Gift", "Other"],
  expense: [
    "Food & Dining",
    "Transport",
    "Housing",
    "Utilities",
    "Health",
    "Education",
    "Shopping",
    "Entertainment",
    "Subscriptions",
    "Savings Transfer",
    "Other",
  ],
};

export const PAYMENT_METHODS = ["UPI", "Card", "Cash", "Bank Transfer", "Wallet", "Other"];

export const JOURNAL_PROMPTS = [
  "What did I accomplish today?",
  "What did I learn?",
  "What went wrong?",
  "What can I improve tomorrow?",
];

export function createDefaultPreferences(): UserPreferences {
  return {
    theme: "light",
    accentColor: "teal",
    fontSize: "normal",
    density: "comfortable",
    currency: "INR",
    habitDefaults: {
      categoryId: "cat-personal",
      trackingType: "boolean",
      scheduleType: "daily",
      reminderTime: "09:00",
    },
    enabledModules: {
      goals: true,
      badges: true,
      journal: true,
      finance: true,
      focus: true,
    },
    notifications: {
      enabled: false,
      dailySummary: false,
      dailySummaryTime: "20:00",
      weeklySummary: false,
      weeklySummaryTime: "19:00",
      goalDeadlines: true,
      quietHoursEnabled: true,
      quietHoursStart: "22:30",
      quietHoursEnd: "07:00",
    },
    gamification: {
      enabled: true,
      badgesEnabled: true,
      pointsEnabled: true,
      celebrationsEnabled: true,
      pointValues: {
        habitComplete: 10,
        focusSession: 15,
        perfectDayBonus: 25,
        perfectWeekBonus: 100,
        streak7Bonus: 50,
        goalCompleteBonus: 200,
      },
      earlyRiserThreshold: "07:30",
    },
  };
}

// 32 extensible built-in badge definitions across all 6 categories
export const DEFAULT_BADGES: BadgeDefinition[] = [
  // Consistency (7)
  {
    id: "first-step",
    name: "First Step",
    description: "Complete your very first habit entry.",
    icon: "Footprints",
    color: "#64748B",
    category: "consistency",
    rarity: "common",
    points: 20,
    condition: { type: "total_completions", threshold: 1 },
  },
  {
    id: "getting-started",
    name: "Getting Started",
    description: "Record 3 successful scheduled days.",
    icon: "CheckCircle2",
    color: "#10B981",
    category: "consistency",
    rarity: "common",
    points: 30,
    condition: { type: "successful_days", threshold: 3 },
  },
  {
    id: "seven-day-warrior",
    name: "Seven Day Warrior",
    description: "Maintain a 7-day scheduled streak on any habit.",
    icon: "Flame",
    color: "#10B981",
    category: "consistency",
    rarity: "uncommon",
    points: 60,
    condition: { type: "streak_days", threshold: 7 },
  },
  {
    id: "two-week-discipline",
    name: "Two Week Discipline",
    description: "Maintain a 14-day scheduled streak on any habit.",
    icon: "ShieldCheck",
    color: "#3B82F6",
    category: "consistency",
    rarity: "rare",
    points: 100,
    condition: { type: "streak_days", threshold: 14 },
  },
  {
    id: "monthly-champion",
    name: "Monthly Champion",
    description: "Reach a 30-day scheduled streak milestone.",
    icon: "Medal",
    color: "#8B5CF6",
    category: "consistency",
    rarity: "epic",
    points: 200,
    condition: { type: "streak_days", threshold: 30 },
  },
  {
    id: "unstoppable",
    name: "Unstoppable",
    description: "Hold strong for a 60-day scheduled streak.",
    icon: "Zap",
    color: "#8B5CF6",
    category: "consistency",
    rarity: "epic",
    points: 350,
    condition: { type: "streak_days", threshold: 60 },
  },
  {
    id: "century-club",
    name: "Century Club",
    description: "Achieve an extraordinary 100-day streak.",
    icon: "Crown",
    color: "#D97706",
    category: "consistency",
    rarity: "legendary",
    points: 600,
    condition: { type: "streak_days", threshold: 100 },
  },

  // Fitness (5)
  {
    id: "first-workout",
    name: "First Workout",
    description: "Complete your first fitness or workout habit.",
    icon: "Dumbbell",
    color: "#64748B",
    category: "fitness",
    rarity: "common",
    points: 20,
    condition: {
      type: "keyword_completions",
      threshold: 1,
      keywords: ["workout", "exercise", "gym", "fitness", "strength", "train", "yoga", "walk", "run"],
      categoryMatch: ["fitness"],
    },
  },
  {
    id: "moving-forward",
    name: "Moving Forward",
    description: "Log 10 completed fitness or workout sessions.",
    icon: "Activity",
    color: "#10B981",
    category: "fitness",
    rarity: "uncommon",
    points: 60,
    condition: {
      type: "keyword_completions",
      threshold: 10,
      keywords: ["workout", "exercise", "gym", "fitness", "strength", "train", "yoga", "walk", "run"],
      categoryMatch: ["fitness"],
    },
  },
  {
    id: "fitness-enthusiast",
    name: "Fitness Enthusiast",
    description: "Complete 30 fitness sessions.",
    icon: "Heart",
    color: "#3B82F6",
    category: "fitness",
    rarity: "rare",
    points: 150,
    condition: {
      type: "keyword_completions",
      threshold: 30,
      keywords: ["workout", "exercise", "gym", "fitness", "strength", "train", "yoga", "walk", "run"],
      categoryMatch: ["fitness"],
    },
  },
  {
    id: "running-rookie",
    name: "Running Rookie",
    description: "Complete your first run or walk session.",
    icon: "Footprints",
    color: "#64748B",
    category: "fitness",
    rarity: "common",
    points: 25,
    condition: {
      type: "keyword_completions",
      threshold: 1,
      keywords: ["run", "running", "jog", "marathon", "walk"],
    },
  },
  {
    id: "distance-seeker",
    name: "Distance Seeker",
    description: "Complete 15 running or distance sessions.",
    icon: "Compass",
    color: "#3B82F6",
    category: "fitness",
    rarity: "rare",
    points: 120,
    condition: {
      type: "keyword_completions",
      threshold: 15,
      keywords: ["run", "running", "jog", "marathon", "walk", "cycle", "cycling", "swim"],
    },
  },

  // Learning & Career (5)
  {
    id: "first-hour",
    name: "First Hour",
    description: "Finish your first focused learning or timer session.",
    icon: "Clock",
    color: "#64748B",
    category: "learning",
    rarity: "common",
    points: 25,
    condition: { type: "focus_sessions", threshold: 1 },
  },
  {
    id: "code-explorer",
    name: "Code Explorer",
    description: "Complete 10 coding or development sessions.",
    icon: "Code2",
    color: "#10B981",
    category: "learning",
    rarity: "uncommon",
    points: 75,
    condition: {
      type: "keyword_completions",
      threshold: 10,
      keywords: ["code", "coding", "program", "dev", "dsa", "leetcode", "software", "build"],
      categoryMatch: ["career"],
    },
  },
  {
    id: "problem-solver",
    name: "Problem Solver",
    description: "Complete 25 tracked problem-solving or study entries.",
    icon: "Brain",
    color: "#3B82F6",
    category: "learning",
    rarity: "rare",
    points: 140,
    condition: {
      type: "keyword_completions",
      threshold: 25,
      keywords: ["problem", "leetcode", "study", "math", "practice", "dsa", "quiz", "learn"],
      categoryMatch: ["academics"],
    },
  },
  {
    id: "knowledge-seeker",
    name: "Knowledge Seeker",
    description: "Log 30 reading or learning sessions.",
    icon: "BookOpen",
    color: "#3B82F6",
    category: "learning",
    rarity: "rare",
    points: 160,
    condition: {
      type: "keyword_completions",
      threshold: 30,
      keywords: ["read", "reading", "book", "course", "study", "learn", "article"],
      categoryMatch: ["reading", "academics"],
    },
  },
  {
    id: "open-source-spirit",
    name: "Open Source Spirit",
    description: "Complete 20 project, coding, or contribution entries.",
    icon: "GitBranch",
    color: "#8B5CF6",
    category: "learning",
    rarity: "epic",
    points: 200,
    condition: {
      type: "keyword_completions",
      threshold: 20,
      keywords: ["open source", "github", "git", "project", "commit", "contribute", "code"],
    },
  },

  // Personal Development (4)
  {
    id: "bookworm",
    name: "Bookworm",
    description: "Complete 5 reading sessions to build a book habit.",
    icon: "Bookmark",
    color: "#10B981",
    category: "personal",
    rarity: "uncommon",
    points: 50,
    condition: {
      type: "keyword_completions",
      threshold: 5,
      keywords: ["read", "book", "reading", "novel", "chapter"],
      categoryMatch: ["reading"],
    },
  },
  {
    id: "early-riser",
    name: "Early Riser",
    description: "Check off 5 habits before your configured morning time.",
    icon: "Sun",
    color: "#10B981",
    category: "personal",
    rarity: "uncommon",
    points: 60,
    condition: { type: "early_completions", threshold: 5 },
  },
  {
    id: "mindful",
    name: "Mindful",
    description: "Complete 10 meditation or mindfulness sessions.",
    icon: "Leaf",
    color: "#3B82F6",
    category: "personal",
    rarity: "rare",
    points: 90,
    condition: {
      type: "keyword_completions",
      threshold: 10,
      keywords: ["meditat", "mindful", "breath", "calm", "gratitude", "yoga"],
    },
  },
  {
    id: "wordsmith",
    name: "Wordsmith",
    description: "Write 10 journal or creative reflection entries.",
    icon: "PenTool",
    color: "#3B82F6",
    category: "personal",
    rarity: "rare",
    points: 100,
    condition: { type: "journal_entries", threshold: 10 },
  },

  // Finance (4)
  {
    id: "first-savings",
    name: "First Savings",
    description: "Save your first positive balance or log a savings goal deposit.",
    icon: "PiggyBank",
    color: "#64748B",
    category: "finance",
    rarity: "common",
    points: 25,
    condition: { type: "savings_total", threshold: 1 },
  },
  {
    id: "smart-spender",
    name: "Smart Spender",
    description: "Track 15 finance transactions consistently.",
    icon: "Wallet",
    color: "#10B981",
    category: "finance",
    rarity: "uncommon",
    points: 60,
    condition: { type: "finance_entries", threshold: 15 },
  },
  {
    id: "independent-earner",
    name: "Independent Earner",
    description: "Log your first income entry in the Finance module.",
    icon: "Coins",
    color: "#10B981",
    category: "finance",
    rarity: "uncommon",
    points: 50,
    condition: { type: "income_entries", threshold: 1 },
  },
  {
    id: "financial-discipline",
    name: "Financial Discipline",
    description: "Log 50 finance entries or build sustained tracking.",
    icon: "TrendingUp",
    color: "#8B5CF6",
    category: "finance",
    rarity: "epic",
    points: 180,
    condition: { type: "finance_entries", threshold: 50 },
  },

  // Special Achievements (7)
  {
    id: "perfect-week",
    name: "Perfect Week",
    description: "Complete all scheduled habits across an entire week.",
    icon: "Star",
    color: "#3B82F6",
    category: "special",
    rarity: "rare",
    points: 150,
    condition: { type: "perfect_week", threshold: 1 },
  },
  {
    id: "perfect-month",
    name: "Perfect Month",
    description: "Complete 100% of scheduled habits in a calendar month.",
    icon: "Trophy",
    color: "#D97706",
    category: "special",
    rarity: "legendary",
    points: 500,
    condition: { type: "perfect_month", threshold: 1 },
  },
  {
    id: "comeback-king",
    name: "Comeback King",
    description: "Return and complete a habit after a gap of 3+ days.",
    icon: "Repeat",
    color: "#3B82F6",
    category: "special",
    rarity: "rare",
    points: 100,
    condition: { type: "comeback", threshold: 1 },
  },
  {
    id: "goal-crusher",
    name: "Goal Crusher",
    description: "Complete your first long-term goal.",
    icon: "Target",
    color: "#8B5CF6",
    category: "special",
    rarity: "epic",
    points: 200,
    condition: { type: "goals_completed", threshold: 1 },
  },
  {
    id: "personal-best",
    name: "Personal Best",
    description: "Surpass a previous habit target or reach 10 total completions.",
    icon: "Award",
    color: "#10B981",
    category: "special",
    rarity: "uncommon",
    points: 75,
    condition: { type: "personal_best", threshold: 1 },
  },
  {
    id: "focused-mind",
    name: "Focused Mind",
    description: "Finish 10 focus timer sessions.",
    icon: "Lightbulb",
    color: "#3B82F6",
    category: "special",
    rarity: "rare",
    points: 110,
    condition: { type: "focus_sessions", threshold: 10 },
  },
  {
    id: "dedicated-tracker",
    name: "Dedicated Tracker",
    description: "Complete 100 total habit entries across all habits.",
    icon: "Sparkles",
    color: "#D97706",
    category: "special",
    rarity: "legendary",
    points: 400,
    condition: { type: "total_completions", threshold: 100 },
  },
];
