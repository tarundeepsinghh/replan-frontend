import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { Goal } from "@/lib/api/types";
import { GOAL_STATUS_LABEL, taskProgress } from "@/lib/format";
import { cn } from "@/lib/utils";

export function GoalStatusBadge({ status }: { status: Goal["status"] }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[10px] tracking-wider uppercase",
        status === "ACTIVE" && "border-moss/50 text-moss",
        status === "PAUSED" && "border-primary/50 text-primary",
      )}
    >
      {GOAL_STATUS_LABEL[status]}
    </Badge>
  );
}

export function GoalCard({ goal }: { goal: Goal }) {
  const tasks = taskProgress(goal.progress);
  const week = Math.min(goal.currentWeek, goal.targetWeeks);
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {/* An ember edge marks goals that are in motion. */}
      {goal.status === "ACTIVE" && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-primary" />}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl leading-snug font-semibold">{goal.title}</h3>
        <GoalStatusBadge status={goal.status} />
      </div>
      <p className="mt-1 font-mono text-xs text-muted-foreground">
        W{String(week).padStart(2, "0")} / {String(goal.targetWeeks).padStart(2, "0")}
      </p>
      {goal.plan?.currentMilestone && (
        <p className="mt-4 text-sm leading-relaxed">
          <span className="text-muted-foreground">This week · </span>
          {goal.plan.currentMilestone.milestone}
        </p>
      )}
      <div className="mt-auto space-y-1.5 pt-5">
        <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
          <span>TASKS DONE</span>
          <span>
            {tasks.done} / {tasks.total}
          </span>
        </div>
        <Progress value={tasks.ratio * 100} aria-label={`${tasks.done} of ${tasks.total} tasks done`} />
      </div>
    </Link>
  );
}
