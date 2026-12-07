"use client";

import { FlagIcon, MoreHorizontalIcon, SkipForwardIcon, Undo2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Task, TodayTask } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-context";
import { minutes, shortDate, todayIn } from "@/lib/format";
import { useSetTaskStatus } from "@/lib/hooks/use-task-actions";
import { cn } from "@/lib/utils";
import { FlagTaskDialog } from "./flag-task-dialog";

type Change = "completed" | "pending" | "skipped";

export function TaskItem({ task, editable = true }: { task: Task | TodayTask; editable?: boolean }) {
  const setStatus = useSetTaskStatus();
  const { user } = useAuth();
  const [flagOpen, setFlagOpen] = useState(false);
  // A change to a task whose day hasn't come yet waits for confirmation.
  const [early, setEarly] = useState<Change | null>(null);
  const today = todayIn(user?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
  const isFuture = task.date > today;

  function change(status: Change) {
    // Undoing is always fine; doing something ahead of schedule gets a
    // quick "are you sure?", so a mis-tap on next week's list is harmless.
    if (isFuture && status !== "pending") setEarly(status);
    else setStatus.mutate({ task, status });
  }
  const done = task.status === "COMPLETED";
  const skipped = task.status === "SKIPPED";
  const goal = "goal" in task ? task.goal : null;

  return (
    <li
      className={cn(
        "flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors",
        done && "border-moss/30 bg-moss/5",
      )}
    >
      <Checkbox
        className="mt-0.5"
        checked={done}
        disabled={!editable || skipped}
        onCheckedChange={(checked) => change(checked ? "completed" : "pending")}
        aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
      />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", (done || skipped) && "text-muted-foreground line-through")}>
          {task.title}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{task.whyItMatters}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">
            {minutes(task.estimatedMinutes)}
          </Badge>
          {skipped && <Badge variant="outline">Not applicable</Badge>}
          {goal && (
            <Link href={`/goals/${goal.id}`} className="truncate text-xs text-primary hover:underline">
              {goal.title}
            </Link>
          )}
        </div>
      </div>
      {editable && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" aria-label="Task options">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          {/* Wide enough that neither option wraps onto two lines. */}
          <DropdownMenuContent align="end" className="min-w-52 [&_[role=menuitem]]:whitespace-nowrap">
            {skipped ? (
              <DropdownMenuItem onSelect={() => change("pending")}>
                <Undo2Icon /> Undo &ldquo;not applicable&rdquo;
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => change("skipped")} disabled={done}>
                <SkipForwardIcon /> Not applicable
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => setFlagOpen(true)} disabled={task.status !== "PENDING"}>
              <FlagIcon /> Doesn&apos;t work for me…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <FlagTaskDialog task={task} open={flagOpen} onOpenChange={setFlagOpen} />
      <AlertDialog open={early !== null} onOpenChange={(open) => !open && setEarly(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {early === "skipped" ? "Mark it not applicable already?" : "Done ahead of schedule?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{task.title}&rdquo; is planned for {shortDate(task.date)}.{" "}
              {early === "skipped"
                ? "It won't count as missed, and it'll drop off that day's list."
                : "Marking it done now counts it toward your progress today."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (early) setStatus.mutate({ task, status: early });
                setEarly(null);
              }}
            >
              {early === "skipped" ? "Mark not applicable" : "Yes, mark done"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
