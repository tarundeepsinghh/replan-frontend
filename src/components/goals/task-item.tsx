"use client";

import { FlagIcon, MoreHorizontalIcon, SkipForwardIcon, Undo2Icon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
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
import { minutes } from "@/lib/format";
import { useSetTaskStatus } from "@/lib/hooks/use-task-actions";
import { cn } from "@/lib/utils";
import { FlagTaskDialog } from "./flag-task-dialog";

export function TaskItem({ task, editable = true }: { task: Task | TodayTask; editable?: boolean }) {
  const setStatus = useSetTaskStatus();
  const [flagOpen, setFlagOpen] = useState(false);
  const done = task.status === "COMPLETED";
  const skipped = task.status === "SKIPPED";
  const goal = "goal" in task ? task.goal : null;

  return (
    <li className={cn("flex items-start gap-3 rounded-xl border bg-card p-4 transition-colors", done && "border-moss/30 bg-moss/5")}>
      <Checkbox
        className="mt-0.5"
        checked={done}
        disabled={!editable || skipped}
        onCheckedChange={(checked) => setStatus.mutate({ task, status: checked ? "completed" : "pending" })}
        aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
      />
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-medium", (done || skipped) && "text-muted-foreground line-through")}>{task.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{task.whyItMatters}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-mono text-[10px]">{minutes(task.estimatedMinutes)}</Badge>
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
          <DropdownMenuContent align="end">
            {skipped ? (
              <DropdownMenuItem onSelect={() => setStatus.mutate({ task, status: "pending" })}>
                <Undo2Icon /> Undo &ldquo;not applicable&rdquo;
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => setStatus.mutate({ task, status: "skipped" })} disabled={done}>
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
    </li>
  );
}
