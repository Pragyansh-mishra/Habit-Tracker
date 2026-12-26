# Changelog

All notable changes to **My Progress** are documented in this file.

## [1.2.1] - 2026-12-26

### Fixed & Improved (First-Time Onboarding & Multi-User Isolation)
- **Strict First-Time Onboarding Gate:** App now validates BOTH `onboardingCompleted === true` AND a valid non-empty user profile (`id` + trimmed `name`) via `hasCompletedValidOnboarding()` and redirects un-onboarded users via React Router to `/onboarding` so the Dashboard never mounts prematurely.
- **Isolated Multi-User Profiles:** Replaced the single global `localStorage` key with per-user isolated storage (`my-progress-users-v1.2`, `my-progress-active-user-v1.2`, `my-progress-user-data-v1.2::<userId>`, per-user backups, and per-user onboarding drafts). Added **Switch / New User** in sidebar/mobile navigation and **Local User Profiles** management in Settings.
- **Removed Hardcoded Default Profile Assumptions:** New profiles start with empty `name`, `purpose`, `wakeUpTime`, `sleepTime`, and zero habits/goals. Generated unique user IDs instead of a static `local-user-1`. Verified zero hardcoded personal names exist in source code (previous `"Good morning, Pragyansh"` came from persisted legacy v1.0 `localStorage`).
- **Enhanced 8-Step Onboarding:** Step 1 now requires both name and primary purpose; Step 5 supports adding/removing per-habit reminders inline; Step 7 supports arranging/reordering dashboard widgets; Step 8 reviews all sections (including Tracking, Schedules & Reminders) with Edit buttons; drafts are scoped per user.
- **Safe Legacy & Single-User Migration:** Existing v1.0 and single-user v1.2 users keep 100% of their data and dashboard access without loss.
- **Settings & Dev Testing:** Renamed restart action to **"Restart Personalisation Setup"** (never deletes data) and added dev-only onboarding test helpers (`?resetOnboarding=1` and **Simulate New User**).

## [1.2.0] - 2026-12-26

### Added
- **8-Step Onboarding Personalisation Wizard** — Profile, custom categories, unlimited habits & editable templates, 6 tracking preferences, custom schedules & rest days, optional goals, dashboard widget & theme selection, live preview, review & launch (`"Your space is ready. Let's make progress."`). Persists draft progress, supports back/skip/editing, and can be restarted safely from Settings without deleting data.
- **Unlimited Habit Management (`/habits`)** — Create, edit, archive, restore, pause/resume, duplicate, reorder, search, filter, categorise, and safely delete habits with full historical preservation.
- **6 Dynamic Tracking Types** — Boolean, Numerical, Duration (hours/minutes), Quantity (number + unit), Avoidance, and configurable Rating scale. Separate `completed`, `missed`, and `skipped` statuses with optional notes and timestamps.
- **Flexible Scheduling** — Every day, selected weekdays, days per week, specific dates per month, every N days, rest days, start/end dates, and pause ranges.
- **Personalised Minimal Dashboard (`/`)** — Light-first design with greeting, date, daily percentage, Today's Habits filters, and 13 toggleable & reorderable widgets.
- **Advanced Calendar (`/calendar`)** — Daily, Weekly, Monthly, Yearly, and Custom range views, category/habit filters, GitHub-style yearly contribution heatmap with tooltips, and clickable date detail sheet for historical editing.
- **Redesigned Analytics (`/analysis`)** — Global KPIs with 8 date presets, individual habit drill-down modal (with quantitative/duration stats), line/bar/donut/category/goal charts, behavioural insights (weekday consistency, improving/declining trends, non-causal correlations), Monthly & Yearly reports, CSV export, and print-to-PDF export.
- **Gamification, Badges & Levels (`/badges`)** — 32 built-in unique badges across 6 categories and 5 rarities, custom badge creation, pinned favourites, idempotent auditable points ledger with automatic reversals on edits/deletes, 10 configurable levels, unlock celebration modal, and disable switches.
- **Goals & Milestones (`/goals`)** — Unlimited goals across 5 types (numerical, financial, duration, milestone, percentage), milestones, priority, deadlines, and habit linking without double-counting.
- **Journal & Mood Tracking (`/journal`)** — Multiple entries per day, mood/energy/productivity ratings, reflection prompts, tags, compressed optional photos, search/filter, and CSV export.
- **Lightweight Finance Module (`/finance`)** — Income & expense tracking, custom categories, payment methods, configurable currency, savings goals, 3 charts, and CSV export (optional/hideable module).
- **Focus Timer** — Configurable focus/break timer dialog accessible from navigation, with habit linking and session history.
- **Reminders & Quiet Hours** — Per-habit reminders, daily/weekly summaries, goal deadline alerts, quiet hours, and optional browser Notification API support.
- **Settings & Data Ownership (`/settings`)** — Profile, avatar upload, light/dark/system theme, accent presets, font size, density, module visibility, habit defaults, dashboard builder, gamification rules, JSON/CSV export, JSON import, manual snapshot backup/restore, selective data deletion, and safe onboarding restart.
- **Safe Legacy Migration** — Automatic idempotent migration from v1.0/v1.1 `localStorage` keys to `my-progress-store-v1.2`, preserving legacy keys untouched.
- **Documentation** — Added `docs/V1.2_PROJECT_LOG.md` and `CHANGELOG.md`.

### Fixed
- Removed hardcoded 6-habit limit and 20-character name cap.
- Fixed division-by-zero (`NaN`) in Analytics when no habits exist.
- Fixed streaks to span month/year boundaries and respect rest days, pause ranges, and skipped days.
- Excluded future days, unscheduled days, rest days, and skipped entries from completion denominators.
- Eliminated repeated `localStorage` parsing during calendar card renders via centralized React context.

## [1.0.0] - Baseline
- Initial habit tracker built with React, TypeScript, Vite, Tailwind CSS, and shadcn/ui.
- 2-step onboarding (user name + up to 6 boolean habits).
- Monthly tracker grid with weekly summary table and monthly completion score ring.
- Basic Analysis view with monthly score, per-habit bars, and monthly heatmap.
- Basic Settings page to edit up to 6 habits and reset local data.
