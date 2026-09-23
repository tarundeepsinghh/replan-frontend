"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "@/lib/api/health";
import { cn } from "@/lib/utils";

// A small live indicator of whether the backend is reachable and healthy.
// It checks the whole path a real request takes: API URL, CORS, and the
// backend's own dependency checks.
export function ApiStatus({ className }: { className?: string }) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    refetchInterval: 30_000,
    retry: false,
  });

  const state = isPending ? "checking" : isError ? "down" : data.status === "ok" ? "ok" : "degraded";

  const label = {
    checking: "Checking API…",
    ok: "API online",
    degraded: "API degraded",
    down: "API unreachable",
  }[state];

  const detail =
    data &&
    [
      data.version !== "dev" ? `v ${data.version}` : null,
      ...Object.entries(data.checks).map(([name, check]) =>
        check.status === "up" ? `${name} ${check.latencyMs}ms` : `${name} down`,
      ),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <p
      role="status"
      className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}
    >
      <span
        aria-hidden
        className={cn(
          "size-2 rounded-full",
          state === "ok" && "bg-emerald-500",
          state === "degraded" && "bg-amber-500",
          state === "down" && "bg-destructive",
          state === "checking" && "animate-pulse bg-muted-foreground/50",
        )}
      />
      <span>
        {label}
        {detail ? ` · ${detail}` : null}
      </span>
    </p>
  );
}
