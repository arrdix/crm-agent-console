import { cn } from "@/lib/utils";

type PulseDotProps = {
  className?: string;
  colorClass?: string;
  sizeClass?: string;
};

export function PulseDot({
  className,
  colorClass = "bg-[var(--success)]",
  sizeClass = "size-1.5",
}: PulseDotProps) {
  return (
    <span className={cn("relative inline-flex", sizeClass, className)}>
      <span className={cn("absolute inset-0 animate-ping rounded-full opacity-25", colorClass)} />
      <span className={cn("absolute inset-0 rounded-full", colorClass)} />
    </span>
  );
}
