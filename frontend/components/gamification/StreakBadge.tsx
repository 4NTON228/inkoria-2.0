// components/gamification/StreakBadge.tsx
"use client";
import { motion } from "framer-motion";

interface StreakBadgeProps {
  streak: number;
}

export function StreakBadge({ streak }: StreakBadgeProps) {
  if (streak <= 0) return null;

  return (
    <motion.div
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-orange-100 to-red-100 border border-orange-200"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
    >
      <motion.span
        className="text-lg"
        animate={{ rotate: [0, -10, 10, -10, 0] }}
        transition={{ repeat: Infinity, duration: 2, repeatDelay: 3 }}
      >
        🔥
      </motion.span>
      <span className="font-bold text-orange-700">{streak}</span>
      <span className="text-xs text-orange-600">
        {streak === 1 ? "день" : streak < 5 ? "дня" : "дней"}
      </span>
    </motion.div>
  );
}
