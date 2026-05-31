"use client";
import { motion } from "framer-motion";

export type AnimationType =
  | "float"
  | "swing"
  | "pulse"
  | "spin"
  | "bounce";

interface Props {
  emoji: string;
  animation: AnimationType;
  isActive: boolean;
  size?: string;
  className?: string;
}

const variants = {
  float: { y: [0, -6, 0], transition: { repeat: Infinity, duration: 2.5, ease: "easeInOut" as const } },
  swing: { rotate: [0, 15, -15, 0], transition: { repeat: Infinity, duration: 1.8, ease: "easeInOut" as const } },
  pulse: { scale: [1, 1.15, 1], transition: { repeat: Infinity, duration: 1.5, ease: "easeInOut" as const } },
  spin: { rotate: [0, 360], transition: { repeat: Infinity, duration: 2, ease: "linear" as const } },
  bounce: { y: [0, -12, 0], transition: { repeat: Infinity, duration: 0.8, ease: "easeOut" as const } },
};

export function AnimatedIcon({ emoji, animation, isActive, size = "1.8rem", className = "" }: Props) {
  return (
    <motion.span
      className={`inline-block ${className}`}
      style={{ fontSize: size, lineHeight: 1 }}
      animate={isActive ? variants[animation] : undefined}
    >
      {emoji}
    </motion.span>
  );
}
