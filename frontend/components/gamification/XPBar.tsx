// components/gamification/XPBar.tsx
"use client";
import { motion } from "framer-motion";

interface XPBarProps {
  xp: number;
  level: number;
  compact?: boolean;
}

function calcXPForLevel(level: number) {
  return Math.pow(level, 2) * 100;
}

function calcXPForPrevLevel(level: number) {
  return level <= 1 ? 0 : Math.pow(level - 1, 2) * 100;
}

export function XPBar({ xp, level, compact = false }: XPBarProps) {
  const currentLevelXP = calcXPForPrevLevel(level);
  const nextLevelXP = calcXPForLevel(level);
  const progress = ((xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-ink-purple">Ур.{level}</span>
        <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-ink-purple to-ink-fuchsia rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, progress)}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-bold text-ink-purple">Уровень {level}</span>
        <span className="text-xs text-gray-500">
          {xp.toLocaleString()} / {nextLevelXP.toLocaleString()} XP
        </span>
      </div>
      <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-ink-purple via-ink-fuchsia to-ink-gold rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(100, progress)}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
