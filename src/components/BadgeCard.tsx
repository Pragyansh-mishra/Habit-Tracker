import { Lock, Pin } from "lucide-react";
import type { BadgeDefinition, UserBadge } from "@/types";
import { getIconComponent } from "@/lib/icons";
import { RARITY_STYLES, hexToRgba } from "@/lib/colors";

interface BadgeCardProps {
  badge: BadgeDefinition;
  unlocked?: UserBadge;
  onTogglePin?: () => void;
  compact?: boolean;
}

export const BadgeCard = ({ badge, unlocked, onTogglePin, compact = false }: BadgeCardProps) => {
  const Icon = getIconComponent(badge.icon);
  const rarity = RARITY_STYLES[badge.rarity];
  const isUnlocked = Boolean(unlocked);

  return (
    <div
      className={`relative rounded-xl border p-3.5 transition-all ${
        isUnlocked
          ? `bg-card ${rarity.border} shadow-soft`
          : "bg-muted/40 border-border opacity-70"
      }`}
    >
      {isUnlocked && onTogglePin && (
        <button
          type="button"
          onClick={onTogglePin}
          title={unlocked?.pinned ? "Unpin badge" : "Pin badge"}
          className={`absolute top-2.5 right-2.5 p-1 rounded-md transition-colors ${
            unlocked?.pinned
              ? "text-primary bg-primary/10"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
      )}

      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
            isUnlocked ? "" : "bg-muted text-muted-foreground"
          }`}
          style={
            isUnlocked
              ? { backgroundColor: hexToRgba(rarity.hex, 0.14), color: rarity.hex }
              : undefined
          }
        >
          {isUnlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
        </div>

        <div className="min-w-0 flex-1 pr-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <h4 className="font-medium text-sm text-foreground truncate">{badge.name}</h4>
          </div>
          {!compact && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{badge.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full ${rarity.bg} ${rarity.text}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${rarity.dot}`} />
              {rarity.label}
            </span>
            <span className="text-[11px] text-muted-foreground font-medium">
              +{badge.points} pts
            </span>
          </div>
          {!compact && isUnlocked && unlocked?.unlockedAt && (
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Unlocked {new Date(unlocked.unlockedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
