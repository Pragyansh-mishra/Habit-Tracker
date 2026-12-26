import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  LayoutDashboard,
  Menu,
  Settings,
  Target,
  Timer,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { FocusTimerDialog } from "./FocusTimerWidget";

interface NavItem {
  path: string;
  label: string;
  icon: typeof LayoutDashboard;
  module?: "goals" | "badges" | "journal" | "finance";
}

const ALL_NAV_ITEMS: NavItem[] = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/habits", label: "Habits", icon: CheckSquare },
  { path: "/calendar", label: "Calendar", icon: Calendar },
  { path: "/analysis", label: "Analytics", icon: BarChart3 },
  { path: "/goals", label: "Goals", icon: Target, module: "goals" },
  { path: "/badges", label: "Badges", icon: Award, module: "badges" },
  { path: "/journal", label: "Journal", icon: BookOpen, module: "journal" },
  { path: "/finance", label: "Finance", icon: Wallet, module: "finance" },
  { path: "/settings", label: "Settings", icon: Settings },
];

export const Navigation = () => {
  const location = useLocation();
  const { state, users, levelInfo, totalPoints, createNewUser, switchUser } = useAppStore();
  const [focusOpen, setFocusOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleItems = ALL_NAV_ITEMS.filter((item) => {
    if (!item.module) return true;
    return state.preferences.enabledModules[item.module] !== false;
  });

  const mobileQuickItems = visibleItems.slice(0, 4);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="no-print hidden md:flex flex-col w-60 shrink-0 border-r border-border bg-card h-screen sticky top-0">
        <div className="px-5 py-5 border-b border-border">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-display font-bold text-sm">
              MP
            </div>
            <div>
              <p className="font-display font-semibold text-sm text-foreground leading-tight">
                My Progress
              </p>
              <p className="text-[11px] text-muted-foreground">v1.2 Workspace</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {visibleItems.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border space-y-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-border bg-background hover:bg-muted/70 transition-colors text-left"
              >
                <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[11px] font-semibold shrink-0 overflow-hidden">
                  {state.user.avatarDataUrl ? (
                    <img src={state.user.avatarDataUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    state.user.name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate">{state.user.name}</p>
                  <p className="text-[10px] text-muted-foreground">Switch / New User</p>
                </div>
                <Users className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="text-xs">Profiles (Isolated)</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {users.map((u) => (
                <DropdownMenuItem
                  key={u.id}
                  onClick={() => u.id !== state.userId && switchUser(u.id)}
                  className="text-xs flex items-center justify-between"
                >
                  <span className="truncate">{u.name || "Setup incomplete"}</span>
                  {u.id === state.userId && (
                    <span className="text-[10px] text-primary font-medium">Active</span>
                  )}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={createNewUser} className="text-xs text-primary">
                <UserPlus className="w-3.5 h-3.5 mr-2" />
                Add New User
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {state.preferences.enabledModules.focus !== false && (
            <Button
              variant="outline"
              size="sm"
              className="w-full justify-start text-xs"
              onClick={() => setFocusOpen(true)}
            >
              <Timer className="w-4 h-4 mr-2 text-primary" />
              Focus Timer
            </Button>
          )}

          {state.preferences.gamification.enabled && (
            <Link
              to="/badges"
              className="block rounded-lg bg-muted/60 px-3 py-2 hover:bg-muted transition-colors"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">
                  Lv.{levelInfo.current.level} · {levelInfo.current.title}
                </span>
                <span className="text-muted-foreground">{totalPoints} pts</span>
              </div>
              <div className="h-1.5 bg-border rounded-full mt-1.5 overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Nav + More Sheet */}
      <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border">
        <div className="grid grid-cols-5 items-center py-1.5 px-1">
          {mobileQuickItems.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <Link
                key={path}
                to={path}
                className={`flex flex-col items-center justify-center py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex flex-col items-center justify-center py-1 rounded-lg text-[11px] font-medium text-muted-foreground"
              >
                <Menu className="w-5 h-5 mb-0.5" />
                <span>More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-2xl">
              <SheetHeader className="text-left mb-4">
                <SheetTitle className="font-display">My Progress</SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-2 pb-4">
                {visibleItems.map(({ path, label, icon: Icon }) => {
                  const isActive = location.pathname === path;
                  return (
                    <Link
                      key={path}
                      to={path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium ${
                        isActive
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      {label}
                    </Link>
                  );
                })}
                {state.preferences.enabledModules.focus !== false && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setFocusOpen(true);
                    }}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border bg-card text-xs font-medium text-foreground"
                  >
                    <Timer className="w-5 h-5 text-primary" />
                    Focus Timer
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    createNewUser();
                  }}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-border bg-card text-xs font-medium text-foreground"
                >
                  <UserPlus className="w-5 h-5 text-primary" />
                  New User
                </button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      <FocusTimerDialog open={focusOpen} onOpenChange={setFocusOpen} />
    </>
  );
};
