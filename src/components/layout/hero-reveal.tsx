"use client";

import { motion } from "motion/react";

export function HeroReveal({ children, delay = 0, className, ...rest }: { children: React.ReactNode; delay?: number; className?: string; "aria-hidden"?: boolean }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
