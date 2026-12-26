import type { BadgeRarity } from "@/types";

export const COLOR_PALETTE = [
  { name: "Teal", value: "#2A9D8F" },
  { name: "Slate Blue", value: "#4F7CAC" },
  { name: "Sage", value: "#5F8D6E" },
  { name: "Indigo", value: "#6366F1" },
  { name: "Amber", value: "#D98A2B" },
  { name: "Terracotta", value: "#D06C5A" },
  { name: "Rose", value: "#C85A7C" },
  { name: "Plum", value: "#8B5CF6" },
  { name: "Cyan", value: "#0891B2" },
  { name: "Stone", value: "#6B7280" },
];

export const LEGACY_COLOR_INDEX_MAP = [
  "#2A9D8F", // habit-1 teal
  "#E08A4E", // habit-2 orange
  "#8B5CF6", // habit-3 purple
  "#D9A426", // habit-4 yellow
  "#D15C7F", // habit-5 pink
  "#3B82B6", // habit-6 blue
];

export interface AccentPreset {
  key: string;
  name: string;
  primary: string; // HSL triplet for CSS variable
  primaryDark: string;
  swatch: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    key: "teal",
    name: "Calm Teal",
    primary: "171 45% 38%",
    primaryDark: "171 45% 52%",
    swatch: "#358C80",
  },
  {
    key: "blue",
    name: "Soft Slate",
    primary: "213 42% 45%",
    primaryDark: "213 50% 60%",
    swatch: "#436EA3",
  },
  {
    key: "sage",
    name: "Forest Sage",
    primary: "145 28% 40%",
    primaryDark: "145 32% 54%",
    swatch: "#498261",
  },
  {
    key: "indigo",
    name: "Muted Indigo",
    primary: "238 45% 56%",
    primaryDark: "238 55% 68%",
    swatch: "#5C60C2",
  },
  {
    key: "amber",
    name: "Warm Clay",
    primary: "28 55% 48%",
    primaryDark: "28 60% 60%",
    swatch: "#BF7537",
  },
  {
    key: "rose",
    name: "Dusty Rose",
    primary: "345 40% 50%",
    primaryDark: "345 48% 64%",
    swatch: "#B34D66",
  },
];

export const RARITY_STYLES: Record<
  BadgeRarity,
  {
    label: string;
    border: string;
    bg: string;
    text: string;
    dot: string;
    hex: string;
  }
> = {
  common: {
    label: "Common",
    border: "border-slate-300 dark:border-slate-700",
    bg: "bg-slate-100 dark:bg-slate-800/70",
    text: "text-slate-600 dark:text-slate-300",
    dot: "bg-slate-400",
    hex: "#64748B",
  },
  uncommon: {
    label: "Uncommon",
    border: "border-emerald-300 dark:border-emerald-700/70",
    bg: "bg-emerald-50 dark:bg-emerald-950/50",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
    hex: "#10B981",
  },
  rare: {
    label: "Rare",
    border: "border-blue-300 dark:border-blue-700/70",
    bg: "bg-blue-50 dark:bg-blue-950/50",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
    hex: "#3B82F6",
  },
  epic: {
    label: "Epic",
    border: "border-violet-300 dark:border-violet-700/70",
    bg: "bg-violet-50 dark:bg-violet-950/50",
    text: "text-violet-700 dark:text-violet-300",
    dot: "bg-violet-500",
    hex: "#8B5CF6",
  },
  legendary: {
    label: "Legendary",
    border: "border-amber-300 dark:border-amber-600/80",
    bg: "bg-amber-50 dark:bg-amber-950/50",
    text: "text-amber-700 dark:text-amber-300",
    dot: "bg-amber-500",
    hex: "#D97706",
  },
};

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return `rgba(42, 157, 143, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
