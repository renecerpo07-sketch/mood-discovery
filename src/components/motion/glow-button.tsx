"use client";

import Link from "next/link";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Magnetic, useRipple } from "./interactive";

const MotionLink = motion.create(Link);

/**
 * Primary CTA: animated violet→pink gradient, magnetic pull, ripple on press,
 * hover lift and a soft glow. Renders a Link when href is given, else a button.
 */
export function GlowButton({
  children,
  href,
  onClick,
  className,
  size = "lg",
  variant = "gradient",
  type = "button",
  disabled,
  magnetic = true,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  size?: "md" | "lg";
  variant?: "gradient" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
  magnetic?: boolean;
}) {
  const { onPointerDown, nodes } = useRipple();
  const cls = cn(
    "group/glow relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full font-heading font-bold tracking-[-0.01em] outline-none transition-[box-shadow,transform] duration-300 focus-visible:ring-2 focus-visible:ring-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50",
    size === "lg" ? "h-14 px-8 text-[15px]" : "h-11 px-6 text-sm",
    variant === "gradient"
      ? "text-on-tone shadow-[0_10px_40px_-12px_color-mix(in_srgb,var(--tone)_70%,transparent)] hover:shadow-[0_16px_60px_-12px_color-mix(in_srgb,var(--tone-2)_75%,transparent)]"
      : "glass text-fg hover:border-lavender/40",
    className,
  );
  const inner = (
    <>
      {variant === "gradient" && (
        <span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(110deg,var(--tone),color-mix(in_srgb,var(--tone)_55%,var(--tone-2)),var(--tone-2),var(--tone))] bg-[length:250%_100%] transition-[background-position] duration-700 group-hover/glow:bg-[position:100%_0]"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      {nodes}
    </>
  );
  const motionProps = { whileHover: { y: -2 }, whileTap: { scale: 0.96 }, transition: { type: "spring" as const, stiffness: 400, damping: 22 } };
  const el = href ? (
    <MotionLink href={href} className={cls} onPointerDown={onPointerDown} data-cursor="button" {...motionProps}>
      {inner}
    </MotionLink>
  ) : (
    <motion.button type={type} onClick={onClick} disabled={disabled} className={cls} onPointerDown={onPointerDown} data-cursor="button" {...motionProps}>
      {inner}
    </motion.button>
  );
  return magnetic ? <Magnetic strength={0.25}>{el}</Magnetic> : el;
}
