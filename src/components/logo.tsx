import { cn } from "@/lib/utils";

// The Replan mark: the planned route (dashed, straight) and the real one
// (solid, bending away and back), arriving at the same ember destination.
// Goals that bend, not break.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn("size-8", className)}>
      <rect width="32" height="32" rx="9" fill="var(--foreground)" />
      <path
        d="M8 23 24 9"
        stroke="var(--background)"
        strokeOpacity=".35"
        strokeWidth="1.6"
        strokeDasharray="2 2.6"
        strokeLinecap="round"
      />
      <path d="M8 23c6 1.5 3-9 9-9 4 0 4-4 7-5" stroke="var(--background)" strokeWidth="2.3" strokeLinecap="round" />
      <circle cx="8" cy="23" r="2.1" fill="var(--background)" />
      <circle cx="24" cy="9" r="2.8" fill="var(--primary)" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-display text-xl font-semibold tracking-tight">replan</span>
    </span>
  );
}
