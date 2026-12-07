"use client";

import { useQuery } from "@tanstack/react-query";
import { GaugeIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { usersApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { useAuth } from "@/lib/auth/auth-context";
import { dismissUsageLimit, limitName, useUsageLimit } from "@/lib/usage-limit";

// What each limit means, in words. The numbers match the backend's
// rate-limit policies.
const LIMITS: Record<string, { title: string; body: string }> = {
  aiDaily: {
    title: "You've used today's AI allowance",
    body: "Each account can make 100 AI requests a day (planning, chats, alternatives, check-in replies). Everything else keeps working: tick off tasks, add notes, browse your plan.",
  },
  planGeneration: {
    title: "That's a lot of new plans for one hour",
    body: "You can create up to 5 plans an hour. Your conversation is saved, so you can build this plan a little later.",
  },
  manualReplan: {
    title: "This plan has been rebuilt 3 times today",
    body: "Give today's version a try. You can rethink this goal's plan again tomorrow.",
  },
  taskReplacement: {
    title: "Lots of task swaps this hour",
    body: "You can ask for alternatives up to 20 times an hour. Try one of the suggestions you already have, or come back in a bit.",
  },
  checkin: {
    title: "Too many check-ins at once",
    body: "Please wait a little before trying again.",
  },
  onboarding: {
    title: "That's a lot of chatting for one hour",
    body: "You can send up to 30 onboarding messages an hour. Your conversation is saved; pick it up again soon.",
  },
  auth: {
    title: "Too many sign-in attempts",
    body: "For your account's safety, please wait a minute before trying again.",
  },
  global: {
    title: "Slow down a little",
    body: "That was a lot of requests in a short time. Please wait a moment and try again.",
  },
};

function waitText(seconds: number | undefined): string | null {
  if (!seconds) return null;
  if (seconds < 90) return `about ${seconds} seconds`;
  if (seconds < 90 * 60) return `about ${Math.ceil(seconds / 60)} minutes`;
  return `about ${Math.round(seconds / 3600)} hours`;
}

export function UsageLimitDialog() {
  const error = useUsageLimit();
  const { token } = useAuth();
  const name = error ? limitName(error) : "global";
  const copy = LIMITS[name] ?? LIMITS.global;
  const wait = waitText((error?.details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds);
  const usage = useQuery({
    queryKey: queryKeys.usage,
    queryFn: ({ signal }) => usersApi.usage(signal),
    enabled: Boolean(error && token),
  });

  return (
    <AlertDialog open={Boolean(error)} onOpenChange={(open) => !open && dismissUsageLimit()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <span className="mb-1 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <GaugeIcon className="size-5" aria-hidden />
          </span>
          <AlertDialogTitle className="font-display text-2xl">{copy.title}</AlertDialogTitle>
          <AlertDialogDescription>{copy.body}</AlertDialogDescription>
        </AlertDialogHeader>
        {usage.data && name !== "auth" && (
          <div className="space-y-1.5 rounded-xl border bg-muted/40 p-3">
            <div className="flex justify-between font-mono text-[11px] text-muted-foreground uppercase">
              <span>AI requests today</span>
              <span>
                {usage.data.ai.used} / {usage.data.ai.limit}
              </span>
            </div>
            <Progress value={(usage.data.ai.used / usage.data.ai.limit) * 100} aria-label="AI usage today" />
            <p className="text-xs text-muted-foreground">
              Resets{" "}
              {new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" }).format(
                new Date(usage.data.ai.resetsAt),
              )}
            </p>
          </div>
        )}
        {wait && <p className="text-sm">You can try again in {wait}.</p>}
        <AlertDialogFooter>
          <AlertDialogAction onClick={dismissUsageLimit}>Got it</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
