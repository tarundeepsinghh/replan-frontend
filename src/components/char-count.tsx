import { cn } from "@/lib/utils";

// "4,120 / 6,000". Hidden until the text gets long, so short answers stay
// uncluttered; it turns amber near the limit.
export function CharCount({ value, max, className }: { value: string; max: number; className?: string }) {
  if (value.length < max * 0.6) return null;
  return (
    <p
      aria-live="polite"
      className={cn(
        "text-right font-mono text-xs tabular-nums text-muted-foreground",
        value.length >= max * 0.9 && "text-ember",
        className,
      )}
    >
      {value.length.toLocaleString()} / {max.toLocaleString()}
    </p>
  );
}
