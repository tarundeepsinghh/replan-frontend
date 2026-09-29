"use client";

import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { GoalCard } from "@/components/goals/goal-card";
import { TaskItem } from "@/components/goals/task-item";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { goalsApi, tasksApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";

export default function GoalsPage() {
  const { user } = useAuth();
  const goals = useQuery({ queryKey: queryKeys.goals, queryFn: ({ signal }) => goalsApi.list(undefined, signal) });
  const today = useQuery({ queryKey: queryKeys.today, queryFn: ({ signal }) => tasksApi.today(signal) });

  const active = goals.data?.filter((g) => g.status === "ACTIVE" || g.status === "PAUSED") ?? [];
  const finished = goals.data?.filter((g) => g.status === "COMPLETED" || g.status === "ABANDONED") ?? [];
  const todo = today.data?.filter((t) => t.status === "PENDING").length ?? 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 px-4 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
            {new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" }).format(new Date())}
          </p>
          <h1 className="mt-2 text-4xl font-semibold">
            {greeting()}
            {user ? `, ${user.name.split(" ")[0]}` : ""}.
          </h1>
          <p className="mt-1 text-muted-foreground">
            {today.data ? (todo ? `${todo} thing${todo === 1 ? "" : "s"} on today's list.` : "Nothing left for today.") : " "}
          </p>
        </div>
        <Button asChild>
          <Link href="/goals/new">
            <PlusIcon /> New goal
          </Link>
        </Button>
      </header>

      <section aria-labelledby="today-heading" className="space-y-3">
        <h2 id="today-heading" className="text-2xl font-semibold">
          Today
        </h2>
        {today.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : today.isError ? (
          <LoadError error={today.error} onRetry={() => void today.refetch()} />
        ) : today.data.length === 0 ? (
          <p className="rounded-2xl border border-dashed bg-card/50 p-6 text-sm text-muted-foreground">
            <span className="font-display text-base text-foreground">A rest day.</span> Nothing scheduled today; rest is part of the plan.
          </p>
        ) : (
          <ul className="space-y-2">
            {today.data.map((task) => (
              <TaskItem key={task.id} task={task} />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="goals-heading" className="space-y-3">
        <h2 id="goals-heading" className="text-2xl font-semibold">
          Your goals
        </h2>
        {goals.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-44" />
            <Skeleton className="h-44" />
          </div>
        ) : goals.isError ? (
          <LoadError error={goals.error} onRetry={() => void goals.refetch()} />
        ) : goals.data.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/50 p-10 text-center">
            <p className="font-display text-2xl">Where do you want to get to?</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Describe something you want to achieve. A short conversation turns it into a week-by-week plan.
            </p>
            <Button asChild>
              <Link href="/goals/new">Set your first goal</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {active.map((goal) => (
              <GoalCard key={goal.id} goal={goal} />
            ))}
          </div>
        )}
        {finished.length > 0 && (
          <details className="pt-2">
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Finished and stopped goals ({finished.length})
            </summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {finished.map((goal) => (
                <GoalCard key={goal.id} goal={goal} />
              ))}
            </div>
          </details>
        )}
      </section>
    </div>
  );
}

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}
