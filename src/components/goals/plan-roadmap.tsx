"use client";

import { useQuery } from "@tanstack/react-query";
import { CheckIcon, FlagIcon } from "lucide-react";
import { LoadError } from "@/components/query-state";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { plansApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type { PlanSource } from "@/lib/api/types";
import { relativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const SOURCE_LABEL: Record<PlanSource, string> = {
  INITIAL: "First plan",
  MANUAL: "You rethought it",
  WEEKLY_REPLAN: "Weekly update",
  REENGAGEMENT: "Fresh start",
};

// The whole journey drawn as a trail: walked weeks in moss, "you are here"
// in ember, the road ahead dashed, and the goal flag at the end.
export function PlanRoadmap({ goalId }: { goalId: string }) {
  const plan = useQuery({ queryKey: queryKeys.plan(goalId), queryFn: ({ signal }) => plansApi.active(goalId, signal) });
  const versions = useQuery({
    queryKey: queryKeys.planVersions(goalId),
    queryFn: ({ signal }) => plansApi.versions(goalId, signal),
  });

  if (plan.isPending) return <Skeleton className="h-64 w-full" />;
  if (plan.isError) return <LoadError error={plan.error} onRetry={() => void plan.refetch()} />;

  const weeks = plan.data.weeks;
  return (
    <div className="grid gap-10 md:grid-cols-[1fr_16rem]">
      <ol className="relative">
        {weeks.map((week, i) => {
          const last = i === weeks.length - 1;
          return (
            <li key={week.week} className="relative flex gap-4 pb-6 last:pb-0">
              {/* The trail segment down to the next week */}
              {!last && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-7 bottom-0 left-[13px] w-0.5",
                    week.isPast ? "bg-moss" : "border-l-2 border-dashed border-muted-foreground/35 bg-transparent",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2 bg-card font-mono text-[11px]",
                  week.isPast && "border-moss bg-moss text-moss-foreground",
                  week.isCurrent && "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20",
                  !week.isPast && !week.isCurrent && "border-muted-foreground/40 text-muted-foreground",
                )}
              >
                {week.isPast ? (
                  <CheckIcon className="size-3.5" />
                ) : last ? (
                  <FlagIcon className="size-3.5" />
                ) : (
                  week.week
                )}
              </span>
              <div className={cn("pt-0.5", !week.isCurrent && !week.isPast && "opacity-80")}>
                <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                  Week {week.week} · {week.theme}
                  {week.isCurrent && <span className="ml-2 text-primary">you are here</span>}
                </p>
                <p className={cn("mt-1", week.isCurrent ? "font-display text-lg" : "text-sm")}>{week.milestone}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <aside className="space-y-3">
        <h3 className="text-lg font-semibold">How the plan changed</h3>
        {versions.data?.map((v) => (
          <div key={v.id} className="rounded-xl border bg-card p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs">v{v.version}</span>
              {v.status === "ACTIVE" && <Badge variant="secondary">Current</Badge>}
            </div>
            <p className="mt-1 font-medium">{SOURCE_LABEL[v.source]}</p>
            <p className="text-xs text-muted-foreground">{relativeTime(v.createdAt)}</p>
            {v.reason && <p className="mt-2 border-l-2 border-primary/50 pl-2 text-xs italic">{v.reason}</p>}
          </div>
        ))}
      </aside>
    </div>
  );
}
