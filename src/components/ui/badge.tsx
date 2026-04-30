import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type BadgeProps = {
  children: ReactNode;
  className?: string;
  tone?: "accent" | "success" | "warn" | "error" | "purple" | "blue" | "muted";
};

const toneClass: Record<NonNullable<BadgeProps["tone"]>, string> = {
  accent: "bg-[var(--accent-soft)] text-[var(--accent)]",
  success: "bg-[var(--success-soft)] text-[var(--success)]",
  warn: "bg-[var(--warn-soft)] text-[var(--warn)]",
  error: "bg-[var(--error-soft)] text-[var(--error)]",
  purple: "bg-[var(--purple-soft)] text-[var(--purple)]",
  blue: "bg-[var(--blue-soft)] text-[var(--blue)]",
  muted: "bg-[var(--surface-raised)] text-[var(--text-muted)]",
};

export function Badge({ children, className, tone = "accent" }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded px-2 py-0.5 text-[12px] font-medium tracking-[0.02em]",
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
