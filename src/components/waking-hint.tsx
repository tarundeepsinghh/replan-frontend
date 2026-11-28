"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// True once `active` has stayed true for `afterMs`.
export function useTakingLong(active: boolean, afterMs = 5_000): boolean {
  const [long, setLong] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLong(true), afterMs);
    return () => {
      clearTimeout(timer);
      setLong(false);
    };
  }, [active, afterMs]);
  return long;
}

// Shown under skeletons that have been loading for a while. On the free plan
// the API sleeps after 15 idle minutes and takes up to a minute to wake; grey
// boxes with no explanation look broken, one sentence makes it a wait.
export function WakingHint({ loading, className }: { loading: boolean; className?: string }) {
  const show = useTakingLong(loading);
  if (!show) return null;
  return (
    <p role="status" className={cn("text-sm text-muted-foreground", className)}>
      Waking the server up. After a quiet spell this takes up to a minute; it&apos;s quick after that.
    </p>
  );
}
