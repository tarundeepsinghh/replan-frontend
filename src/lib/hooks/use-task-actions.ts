"use client";

import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { tasksApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { Goal, Task } from "@/lib/api/types";
import { taskProgress } from "@/lib/format";

// "3 of 13 tasks done": a little acknowledgement when a box is ticked, using
// the goal's counts already in the cache (from before this task changed).
function completionMessage(queryClient: QueryClient, goalId: string): string {
  const goal =
    queryClient.getQueryData<Goal>(queryKeys.goal(goalId)) ??
    queryClient.getQueryData<Goal[]>(queryKeys.goals)?.find((g) => g.id === goalId);
  if (!goal) return "Done. Nice work.";
  const { done, total } = taskProgress(goal.progress);
  return `Done. ${Math.min(done + 1, total)} of ${total} tasks for "${goal.title}".`;
}

type SettableStatus = "completed" | "pending" | "skipped";

// Everything that shows tasks or progress for a goal.
export function refreshGoal(queryClient: QueryClient, goalId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.today }),
    queryClient.invalidateQueries({ queryKey: queryKeys.goal(goalId) }),
    queryClient.invalidateQueries({ queryKey: queryKeys.goals, exact: true }),
  ]);
}

// Applies a change to a task in every cached task list that contains it
// (today's list, week lists), so the UI updates before the server answers.
function patchCachedTask(queryClient: QueryClient, taskId: string, patch: Partial<Task>) {
  for (const key of [queryKeys.today, ["goals"]]) {
    queryClient.setQueriesData<unknown>({ queryKey: key }, (data: unknown) =>
      Array.isArray(data) && (data as Task[]).some((t) => t?.id === taskId)
        ? (data as Task[]).map((t) => (t.id === taskId ? { ...t, ...patch } : t))
        : data,
    );
  }
}

export function useSetTaskStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ task, status }: { task: Task; status: SettableStatus }) => tasksApi.setStatus(task.id, status),
    // Optimistic update: tick the box now, undo it if the server says no.
    onMutate: async ({ task, status }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.today });
      const snapshot = [
        ...queryClient.getQueriesData({ queryKey: queryKeys.today }),
        ...queryClient.getQueriesData({ queryKey: ["goals"] }),
      ];
      patchCachedTask(queryClient, task.id, {
        status: status.toUpperCase() as Task["status"],
        completedAt: status === "completed" ? new Date().toISOString() : null,
      });
      return { snapshot };
    },
    onSuccess: (_data, { task, status }) => {
      if (status === "completed") toast.success(completionMessage(queryClient, task.goalId));
    },
    onError: (error, _vars, context) => {
      context?.snapshot.forEach(([key, data]) => queryClient.setQueryData(key, data));
      toast.error(errorMessage(error));
    },
    onSettled: (_data, _error, { task }) => refreshGoal(queryClient, task.goalId),
  });
}
