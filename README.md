# ✨ Habit Tracker

A clean and simple web app to build better habits. Pick the habits you care about, check them off every day, and watch your progress grow over time.

🔗 **Live demo:** [my-progress-five.vercel.app](https://my-progress-five.vercel.app)

---

## 📸 Screenshots

> Add your screenshots to a `screenshots/` folder (or `public/`) and update the paths below.

| Onboarding | Tracker |
| --- | --- |
| ![Onboarding](screenshots/onboarding.png) | ![Tracker](screenshots/tracker.png) |

| Analysis |
| --- |
| ![Analysis](screenshots/analysis.png) |

---

## 🚀 Features

- **Quick onboarding** – Add up to 6 habits you want to track, or use one-tap suggestions like Exercise, Reading, Meditation, Coding, Healthy Eating and Sleep 8 Hours.
- **Monthly calendar** – See every day of the month with its own checklist, and today highlighted.
- **Weekly overview** – A table showing each habit's completion for every day of the week.
- **Monthly score** – A progress ring showing your overall completion percentage.
- **Analysis dashboard**
  - Monthly score, total completions, best habit and average streak
  - Per-habit breakdown with progress bars, current streak and best streak
  - Daily completion heatmap
- **Month navigation** – Move between months to review past progress.
- **Color-coded habits** – Each habit gets its own color so it's easy to scan.
- **Responsive, minimal UI** – Soft colors and a distraction-free layout.

---

## 🛠️ Tech Stack

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) – fast dev server and build tool
- [Tailwind CSS](https://tailwindcss.com/) – styling
- [shadcn/ui](https://ui.shadcn.com/) – UI components
- [ESLint](https://eslint.org/) – linting
- [Vercel](https://vercel.com/) – deployment

---

## 📁 Project Structure

```
├── public/              # Static assets
├── src/
│   ├── components/      # Reusable UI components
│   ├── hooks/           # Custom React hooks
│   ├── lib/             # Helpers and utilities
│   ├── pages/           # App pages (Tracker, Analysis, Settings)
│   ├── App.tsx          # Root component
│   ├── main.tsx         # Entry point
│   └── index.css        # Global styles
├── index.html
├── package.json
├── tailwind.config.ts
├── vite.config.ts
└── components.json      # shadcn/ui config
```

---

## ⚙️ Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ (or [Bun](https://bun.sh/))

### Installation

```bash
# Clone the repository
git clone https://github.com/Pragyansh-mishra/Habit-Tracker.git

# Go into the project folder
cd Habit-Tracker

# Install dependencies
npm install
# or
bun install
```

### Run locally

```bash
npm run dev
```

Then open the URL shown in your terminal (usually `http://localhost:5173`).

### Build for production

```bash
npm run build
npm run preview
```

---

## 🧭 How to Use

1. Enter your name and add up to **6 habits** (type your own or tap a suggestion).
2. Click **Start Tracking**.
3. On the **Tracker** page, tick off your habits each day.
4. Open **Analysis** to see your streaks, best habit and heatmap.
5. Use **Settings** to manage your habits and preferences.

---

## 🗺️ Roadmap

- [ ] Reminders and notifications
- [ ] Dark mode
- [ ] Export / import data
- [ ] Custom habit colors and icons

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repo
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is open source. Add a license of your choice (e.g. [MIT](https://choosealicense.com/licenses/mit/)).

---

Made with ❤️ by [Pragyansh Mishra](https://github.com/Pragyansh-mishra)
