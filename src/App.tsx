import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useAppStore } from "./lib/store";
import { ThemeSync } from "./components/ThemeSync";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Onboarding } from "./pages/Onboarding";
import { Dashboard } from "./pages/Dashboard";
import { Habits } from "./pages/Habits";
import { CalendarPage } from "./pages/CalendarPage";
import { Analysis } from "./pages/Analysis";
import { Goals } from "./pages/Goals";
import { Badges } from "./pages/Badges";
import { Journal } from "./pages/Journal";
import { Finance } from "./pages/Finance";
import { Settings } from "./pages/Settings";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AppRoutes = () => {
  const { isOnboardingRequired } = useAppStore();

  return (
    <BrowserRouter>
      {isOnboardingRequired ? (
        <Routes>
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Navigate to="/onboarding" replace />} />
        </Routes>
      ) : (
        <Routes>
          <Route path="/onboarding" element={<Navigate to="/" replace />} />
          <Route path="/" element={<Dashboard />} />
          <Route path="/habits" element={<Habits />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/analysis" element={<Analysis />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/badges" element={<Badges />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/finance" element={<Finance />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      )}
    </BrowserRouter>
  );
};

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <ThemeSync>
          <TooltipProvider>
            <Toaster />
            <Sonner position="bottom-right" />
            <AppRoutes />
          </TooltipProvider>
        </ThemeSync>
      </AppProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
