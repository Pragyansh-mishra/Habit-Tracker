import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { ACCENT_PRESETS } from "@/lib/colors";

export const ThemeSync: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state } = useAppStore();
  const { theme, accentColor, fontSize, density } = state.preferences;

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const isDark = theme === "dark" || (theme === "system" && prefersDark);
      root.classList.toggle("dark", isDark);

      const preset = ACCENT_PRESETS.find((p) => p.key === accentColor) || ACCENT_PRESETS[0];
      const primary = isDark ? preset.primaryDark : preset.primary;
      root.style.setProperty("--primary", primary);
      root.style.setProperty("--ring", primary);
      root.style.setProperty("--sidebar-primary", primary);
      root.style.setProperty("--sidebar-ring", primary);
    };

    applyTheme();
    root.setAttribute("data-font-size", fontSize || "normal");
    root.classList.toggle("density-compact", density === "compact");
    root.classList.toggle("density-comfortable", density !== "compact");

    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", applyTheme);
      return () => mq.removeEventListener("change", applyTheme);
    }
  }, [theme, accentColor, fontSize, density]);

  return <>{children}</>;
};
