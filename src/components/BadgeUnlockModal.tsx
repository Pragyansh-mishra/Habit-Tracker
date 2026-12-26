import { motion, AnimatePresence } from "framer-motion";
import { Award, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";
import { getIconComponent } from "@/lib/icons";
import { RARITY_STYLES, hexToRgba } from "@/lib/colors";

export const BadgeUnlockModal = () => {
  const { celebrationQueue, dismissCelebration } = useAppStore();
  const navigate = useNavigate();
  const badge = celebrationQueue[0];

  if (!badge) return null;

  const Icon = getIconComponent(badge.icon);
  const rarity = RARITY_STYLES[badge.rarity];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30 backdrop-blur-[2px]">
        <motion.div
          key={badge.id}
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 shadow-medium text-center"
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary mb-4">
            <Award className="w-4 h-4" />
            Achievement Unlocked
          </div>

          <motion.div
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 18 }}
            className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4"
            style={{ backgroundColor: hexToRgba(rarity.hex, 0.14), color: rarity.hex }}
          >
            <Icon className="w-8 h-8" />
          </motion.div>

          <h3 className="font-display text-xl font-semibold text-foreground">{badge.name}</h3>
          <p className="text-sm text-muted-foreground mt-1.5">{badge.description}</p>

          <div className="flex items-center justify-center gap-2 mt-4">
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${rarity.bg} ${rarity.text}`}>
              {rarity.label}
            </span>
            <span className="text-xs font-semibold text-primary">+{badge.points} points</span>
          </div>

          <div className="flex gap-2 mt-6">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                dismissCelebration();
                navigate("/badges");
              }}
            >
              Collection
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Button>
            <Button className="flex-1" onClick={dismissCelebration}>
              Nice!
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
