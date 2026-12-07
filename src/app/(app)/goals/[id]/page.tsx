"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeftIcon, CalendarCheckIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ConversationPanel } from "@/components/goals/conversation-panel";
import { GoalActions } from "@/components/goals/goal-actions";
import { GoalStatusBadge } from "@/components/goals/goal-card";
import { NotesPanel } from "@/components/goals/notes-panel";
import { PlanRoadmap } from "@/components/goals/plan-roadmap";
import { WeekTasks } from "@/components/goals/week-tasks";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WakingHint } from "@/components/waking-hint";
import { goalsApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";
import { daysBetween, percent, shortDate, taskProgress, todayIn } from "@/lib/format";

// The check-in reviews a week, so it's the main action only near the end of
// one (its last two days, or once it's over). Earlier it's still there, but
// as a quiet button: on day 1 it was the most prominent thing on the page.
function checkinIsDue(startDate: string, currentWeek: number, today: string): boolean {
  const dayOfWeek = daysBetween(startDate, today) - (currentWeek - 1) * 7 + 1; // 1..7
  return dayOfWeek >= 6;
}

export default function GoalPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const goal = useQuery({ queryKey: queryKeys.goal(id), queryFn: ({ signal }) => goalsApi.get(id, signal) });

  if (goal.isPending) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-10">
        <WakingHint loading />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (goal.isError) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10">
        <LoadError error={goal.error} onRetry={() => void goal.refetch()} />
      </div>
    );
  }

  const g = goal.data;
  const { progress } = g;
  const tasks = taskProgress(progress);
  const today = todayIn(user?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
  const checkinDue = checkinIsDue(g.startDate, g.currentWeek, today);
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8">
      <Link
        href="/goals"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> All goals
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-4xl font-semibold">{g.title}</h1>
            <GoalStatusBadge status={g.status} />
          </div>
          <p className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
            Week {Math.min(g.currentWeek, g.targetWeeks)} of {g.targetWeeks}
            {g.pausedUntil && ` · paused until ${shortDate(g.pausedUntil)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {g.status === "ACTIVE" && (
            <Button asChild variant={checkinDue ? "default" : "outline"}>
              <Link href={`/goals/${g.id}/checkin`}>
                <CalendarCheckIcon /> Week {Math.min(g.currentWeek, g.targetWeeks)} check-in
              </Link>
            </Button>
          )}
          <GoalActions goal={g} />
        </div>
      </header>

      <Card>
        <CardContent className="grid gap-6 py-2 sm:grid-cols-[1fr_auto]">
          <div className="space-y-2">
            <p className="font-mono text-[11px] tracking-[0.18em] text-primary uppercase">This week&apos;s milestone</p>
            <p className="font-display text-2xl leading-snug">
              {g.plan?.currentMilestone?.milestone ?? "Your plan continues soon."}
            </p>
          </div>
          <div className="min-w-48 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tasks done</span>
              <span className="font-medium">
                {tasks.done} of {tasks.total}
              </span>
            </div>
            <Progress value={tasks.ratio * 100} aria-label={`${tasks.done} of ${tasks.total} tasks done`} />
            <p className="text-xs text-muted-foreground">
              {progress.missed} missed · {progress.dueToday} today · {progress.upcoming} upcoming
              {/* The on-time rate only means something once tasks have been due. */}
              {progress.completionRate !== null && progress.missed > 0 && (
                <> · {percent(progress.completionRate)} of due tasks done</>
              )}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="week">
        <TabsList>
          <TabsTrigger value="week">Tasks</TabsTrigger>
          <TabsTrigger value="roadmap">Roadmap</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="conversation">Conversation</TabsTrigger>
        </TabsList>
        <TabsContent value="week" className="pt-4">
          <WeekTasks goal={g} />
        </TabsContent>
        <TabsContent value="roadmap" className="pt-4">
          <PlanRoadmap goalId={g.id} />
        </TabsContent>
        <TabsContent value="notes" className="pt-4">
          <NotesPanel goalId={g.id} />
        </TabsContent>
        <TabsContent value="conversation" className="pt-4">
          <ConversationPanel goal={g} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
