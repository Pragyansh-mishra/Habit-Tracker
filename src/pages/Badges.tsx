import { useMemo, useState } from "react";
import { Award, History, Pin, Plus, Sparkles, Trophy } from "lucide-react";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BadgeCard } from "@/components/BadgeCard";
import { useAppStore } from "@/lib/store";
import { getAllBadges } from "@/lib/gamification";
import { RARITY_STYLES } from "@/lib/colors";
import type { BadgeCategory, BadgeRarity } from "@/types";
import { toast } from "sonner";

export const Badges = () => {
  const { state, totalPoints, levelInfo, togglePinBadge, addCustomBadge } = useAppStore();
  const [filter, setFilter] = useState<"all" | "unlocked" | "locked" | BadgeRarity>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newRarity, setNewRarity] = useState<BadgeRarity>("rare");
  const [newCategory, setNewCategory] = useState<BadgeCategory>("special");
  const [newPoints, setNewPoints] = useState("100");
  const [newThreshold, setNewThreshold] = useState("10");

  const handleCreateCustomBadge = () => {
    if (!newName.trim()) {
      toast.error("Badge name is required.");
      return;
    }
    addCustomBadge({
      name: newName.trim(),
      description: newDesc.trim() || "Custom personal achievement",
      icon: "Award",
      color: RARITY_STYLES[newRarity].hex,
      category: newCategory,
      rarity: newRarity,
      points: Math.max(5, parseInt(newPoints || "50", 10) || 50),
      condition: {
        type: "total_completions",
        threshold: Math.max(1, parseInt(newThreshold || "10", 10) || 10),
      },
    });
    setNewName("");
    setNewDesc("");
    setCreateOpen(false);
    toast.success("Custom badge added to collection");
  };

  const allBadges = useMemo(() => getAllBadges(state), [state]);
  const unlockedCount = useMemo(
    () => allBadges.filter((b) => Boolean(state.userBadges[b.id])).length,
    [allBadges, state.userBadges]
  );

  const pinnedBadges = useMemo(
    () => allBadges.filter((b) => state.userBadges[b.id]?.pinned),
    [allBadges, state.userBadges]
  );

  const filtered = useMemo(() => {
    return allBadges.filter((b) => {
      const unlocked = Boolean(state.userBadges[b.id]);
      if (filter === "unlocked") return unlocked;
      if (filter === "locked") return !unlocked;
      if (filter !== "all") return b.rarity === filter;
      return true;
    });
  }, [allBadges, state.userBadges, filter]);

  const collectionPct = allBadges.length > 0 ? Math.round((unlockedCount / allBadges.length) * 100) : 0;

  return (
    <Layout>
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-foreground">
            Badges & Levels
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Rewarding consistency, effort, and real milestones — zero duplicate farming
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Add Custom Badge
        </Button>
      </header>

      {/* Summary Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="soft-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Collection Progress</p>
            <p className="font-display text-xl font-semibold text-foreground">
              {unlockedCount} / {allBadges.length} badges
            </p>
            <div className="h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-primary rounded-full" style={{ width: `${collectionPct}%` }} />
            </div>
          </div>
        </div>

        <div className="soft-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Level {levelInfo.current.level}</p>
            <p className="font-display text-xl font-semibold text-foreground">
              {levelInfo.current.title}
            </p>
            <div className="h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {levelInfo.next
                ? `${levelInfo.pointsForNext} pts to Level ${levelInfo.next.level}`
                : "Maximum level reached"}
            </p>
          </div>
        </div>

        <div className="soft-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Points</p>
            <p className="font-display text-2xl font-semibold text-foreground">
              {totalPoints.toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {state.pointsLedger.length} ledger transactions
            </p>
          </div>
        </div>
      </div>

      {!state.preferences.gamification.enabled && (
        <div className="mb-5 p-4 rounded-xl border border-border bg-muted/40 text-sm text-muted-foreground">
          Gamification is currently disabled in Settings. Re-enable it anytime to earn new badges and points.
        </div>
      )}

      {pinnedBadges.length > 0 && (
        <div className="mb-6">
          <h2 className="font-display text-sm font-semibold text-foreground flex items-center gap-1.5 mb-2.5">
            <Pin className="w-4 h-4 text-primary" /> Pinned Favourites
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {pinnedBadges.map((b) => (
              <BadgeCard
                key={b.id}
                badge={b}
                unlocked={state.userBadges[b.id]}
                onTogglePin={() => togglePinBadge(b.id)}
              />
            ))}
          </div>
        </div>
      )}

      <Tabs defaultValue="collection" className="space-y-4">
        <TabsList>
          <TabsTrigger value="collection">Badge Collection</TabsTrigger>
          <TabsTrigger value="ledger">
            <History className="w-3.5 h-3.5 mr-1.5" /> Points Ledger
          </TabsTrigger>
          <TabsTrigger value="levels">Levels</TabsTrigger>
        </TabsList>

        <TabsContent value="collection" className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "unlocked", "locked", "common", "uncommon", "rare", "epic", "legendary"] as const).map(
              (f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize border transition-colors ${
                    filter === f
                      ? "bg-primary/10 border-primary text-primary"
                      : "border-border bg-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {f}
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((badge) => (
              <BadgeCard
                key={badge.id}
                badge={badge}
                unlocked={state.userBadges[badge.id]}
                onTogglePin={() => togglePinBadge(badge.id)}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="ledger">
          <div className="soft-card p-5">
            <h2 className="font-display text-base font-semibold mb-3">Points Transaction Ledger</h2>
            {state.pointsLedger.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No points earned yet. Complete habits, focus sessions, or goals to build history.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="text-left py-2 pr-3 font-medium">Date</th>
                      <th className="text-left py-2 pr-3 font-medium">Activity</th>
                      <th className="text-left py-2 pr-3 font-medium">Reason</th>
                      <th className="text-right py-2 font-medium">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {state.pointsLedger.slice(0, 100).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{tx.dateKey}</td>
                        <td className="py-2 pr-3 font-medium text-foreground">{tx.activity}</td>
                        <td className="py-2 pr-3 text-muted-foreground">{tx.reason}</td>
                        <td className="py-2 text-right font-semibold text-primary whitespace-nowrap">
                          +{tx.points}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="levels">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.levels.map((lvl) => {
              const reached = totalPoints >= lvl.minPoints;
              const isCurrent = levelInfo.current.level === lvl.level;
              return (
                <div
                  key={lvl.level}
                  className={`soft-card p-4 ${isCurrent ? "border-primary ring-1 ring-primary/30" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold">
                      Level {lvl.level}: {lvl.title}
                    </span>
                    <span className={`text-xs font-medium ${reached ? "text-primary" : "text-muted-foreground"}`}>
                      {isCurrent ? "Current" : reached ? "Unlocked" : "Locked"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {lvl.minPoints.toLocaleString()} points required
                  </p>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Create Custom Badge</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium">Badge Name *</label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g., Quarter Champion" className="mt-1" />
            </div>
            <div>
              <label className="text-xs font-medium">Description</label>
              <Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="What unlocks this badge?" className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-medium">Rarity</label>
                <Select value={newRarity} onValueChange={(v) => setNewRarity(v as BadgeRarity)}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="common">Common</SelectItem>
                    <SelectItem value="uncommon">Uncommon</SelectItem>
                    <SelectItem value="rare">Rare</SelectItem>
                    <SelectItem value="epic">Epic</SelectItem>
                    <SelectItem value="legendary">Legendary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Category</label>
                <Select value={newCategory} onValueChange={(v) => setNewCategory(v as BadgeCategory)}>
                  <SelectTrigger className="mt-1 h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consistency">Consistency</SelectItem>
                    <SelectItem value="fitness">Fitness</SelectItem>
                    <SelectItem value="learning">Learning</SelectItem>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="finance">Finance</SelectItem>
                    <SelectItem value="special">Special</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs font-medium">Points</label>
                <Input type="number" min={5} value={newPoints} onChange={(e) => setNewPoints(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <label className="text-xs font-medium">Completions Required</label>
                <Input type="number" min={1} value={newThreshold} onChange={(e) => setNewThreshold(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreateCustomBadge}>Add Badge</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};
