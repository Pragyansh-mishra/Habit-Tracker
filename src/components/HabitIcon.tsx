import { getIconComponent } from "@/lib/icons";
import { hexToRgba } from "@/lib/colors";

interface HabitIconProps {
  icon: string;
  color: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const HabitIcon = ({ icon, color, size = "md", className = "" }: HabitIconProps) => {
  const Icon = getIconComponent(icon);
  const box = size === "sm" ? "w-7 h-7 rounded-md" : size === "lg" ? "w-11 h-11 rounded-xl" : "w-9 h-9 rounded-lg";
  const ico = size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-5 h-5" : "w-4 h-4";
  return (
    <div
      className={`${box} flex items-center justify-center shrink-0 ${className}`}
      style={{ backgroundColor: hexToRgba(color, 0.14), color }}
    >
      <Icon className={ico} />
    </div>
  );
};
