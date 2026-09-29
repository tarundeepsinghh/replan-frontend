"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { tasksApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type { Goal, Task } from "@/lib/api/types";
import { shortDate } from "@/lib/format";
import { TaskItem } from "./task-item";

// One goal week at a time, grouped by day, with previous/next navigation.
export function WeekTasks({ goal }: { goal: Goal }) {
  const [week, setWeek] = useState(goal.currentWeek);
  const tasks = useQuery({
    queryKey: queryKeys.week(goal.id, week),
    queryFn: ({ signal }) => tasksApi.week(goal.id, week, signal),
  });

  const byDate = new Map<string, Task[]>();
  for (const task of tasks.data ?? []) byDate.set(task.date, [...(byDate.get(task.date) ?? []), task]);
  const beyondHorizon = week > goal.currentWeek + 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setWeek((w) => w - 1)} disabled={week <= 1}>
          <ChevronLeftIcon /> Previous
        </Button>
        <p className="text-sm font-medium">
          Week {week}
          {week === goal.currentWeek && <span className="text-muted-foreground"> · this week</span>}
        </p>
        <Button variant="ghost" size="sm" onClick={() => setWeek((w) => w + 1)} disabled={week >= goal.targetWeeks}>
          Next <ChevronRightIcon />
        </Button>
      </div>

      {tasks.isPending ? (
        <Skeleton className="h-40 w-full" />
      ) : tasks.isError ? (
        <LoadError error={tasks.error} onRetry={() => void tasks.refetch()} />
      ) : byDate.size === 0 ? (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          {beyondHorizon
            ? "Tasks for this week are planned as you get closer, based on how things go."
            : "No tasks this week."}
        </p>
      ) : (
        [...byDate.entries()].map(([date, dayTasks]) => (
          <section key={date} className="space-y-2">
            <h3 className="text-sm font-medium text-muted-foreground">{shortDate(date)}</h3>
            <ul className="space-y-2">
              {dayTasks.map((task) => (
                <TaskItem key={task.id} task={task} editable={goal.status === "ACTIVE"} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
