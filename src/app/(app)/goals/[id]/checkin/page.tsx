"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { ChatBubble } from "@/components/chat-bubble";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { checkinsApi, goalsApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { Checkin } from "@/lib/api/types";
import { percent, shortDate } from "@/lib/format";
import { refreshGoal } from "@/lib/hooks/use-task-actions";
import { cn } from "@/lib/utils";

// A rating in words, not stars: "rough" is a normal answer, not a failing grade.
const RATINGS = [
  { value: 1, label: "Rough" },
  { value: 2, label: "Hard" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
];

export default function CheckinPage() {
  const { id } = useParams<{ id: string }>();
  const goal = useQuery({ queryKey: queryKeys.goal(id), queryFn: ({ signal }) => goalsApi.get(id, signal) });
  const week = useQuery({
    queryKey: queryKeys.checkinCurrent(id),
    queryFn: ({ signal }) => checkinsApi.current(id, signal),
  });
  const history = useQuery({ queryKey: queryKeys.checkins(id), queryFn: ({ signal }) => checkinsApi.list(id, signal) });

  if (week.isPending || goal.isPending) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-10">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  if (week.isError)
    return (
      <Page>
        <LoadError error={week.error} onRetry={() => void week.refetch()} />
      </Page>
    );
  if (goal.isError)
    return (
      <Page>
        <LoadError error={goal.error} onRetry={() => void goal.refetch()} />
      </Page>
    );

  const status = week.data;
  const past = (history.data ?? []).filter((c) => c.id !== status.checkin?.id);
  return (
    <Page>
      <Link
        href={`/goals/${id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> {goal.data.title}
      </Link>
      <header className="mt-6">
        <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
          {shortDate(status.weekStart)} – {shortDate(status.weekEnd)}
        </p>
        <h1 className="mt-2 text-4xl font-semibold">Week {status.week} check-in</h1>
      </header>

      <div className="mt-6 space-y-2 rounded-2xl border bg-card p-4">
        <div className="flex justify-between font-mono text-[11px] text-muted-foreground uppercase">
          <span>Done this week</span>
          <span>
            {status.completed} of {status.due} due{status.remaining ? ` · ${status.remaining} still ahead` : ""}
          </span>
        </div>
        <Progress value={status.due ? (status.completed / status.due) * 100 : 0} aria-label="Done this week" />
      </div>

      {goal.data.status !== "ACTIVE" ? (
        <p className="mt-8 text-sm text-muted-foreground">Resume this goal to check in.</p>
      ) : status.checkin ? (
        <CheckinResult checkin={status.checkin} />
      ) : (
        <CheckinForm goalId={id} />
      )}

      {past.length > 0 && (
        <section className="mt-12 space-y-3">
          <h2 className="text-xl font-semibold">Earlier weeks</h2>
          {past.map((c) => (
            <div key={c.id} className="rounded-xl border bg-card p-4">
              <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">
                Week {c.week} · {RATINGS[c.rating - 1].label} · {percent(c.completionRate)} done
              </p>
              {c.journal && <p className="mt-2 text-sm italic">&ldquo;{c.journal}&rdquo;</p>}
              {c.feedback && <p className="mt-2 font-display text-sm">{c.feedback}</p>}
            </div>
          ))}
        </section>
      )}
    </Page>
  );
}

function Page({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-2xl px-4 py-8">{children}</div>;
}

function CheckinForm({ goalId }: { goalId: string }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState<number | null>(null);
  const [journal, setJournal] = useState("");
  const submit = useMutation({
    mutationFn: () => checkinsApi.create(goalId, { rating: rating!, journal: journal.trim() || undefined }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.checkins(goalId) });
      await refreshGoal(queryClient, goalId);
      // The re-plan runs in the background; pick up its notification soon.
      setTimeout(() => void queryClient.invalidateQueries({ queryKey: queryKeys.inbox }), 8_000);
    },
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (rating) submit.mutate();
  }

  return (
    <form onSubmit={onSubmit} className="mt-8 space-y-6">
      <fieldset>
        <legend className="font-display text-xl">How was the week?</legend>
        <p className="mt-1 text-sm text-muted-foreground">An honest answer helps more than a good-looking one.</p>
        <div className="mt-4 grid grid-cols-5 gap-2" role="radiogroup">
          {RATINGS.map((r) => (
            <button
              key={r.value}
              type="button"
              role="radio"
              aria-checked={rating === r.value}
              onClick={() => setRating(r.value)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border bg-card px-2 py-3 transition-colors hover:bg-accent",
                rating === r.value && "border-primary bg-primary/10 text-primary",
              )}
            >
              <span className="font-display text-2xl">{r.value}</span>
              <span className="text-xs">{r.label}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="space-y-2">
        <label htmlFor="journal" className="font-display text-xl">
          What happened? <span className="font-sans text-sm text-muted-foreground">(optional)</span>
        </label>
        <Textarea
          id="journal"
          value={journal}
          onChange={(e) => setJournal(e.target.value)}
          placeholder="What helped, what got in the way, anything that changed…"
          maxLength={2000}
          className="min-h-28"
        />
      </div>
      {submit.isError && (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage(submit.error)}
        </p>
      )}
      <Button type="submit" size="lg" disabled={!rating || submit.isPending}>
        {submit.isPending && <Loader2Icon className="animate-spin" />}
        {submit.isPending ? "The coach is reading…" : "Check in"}
      </Button>
    </form>
  );
}

function CheckinResult({ checkin }: { checkin: Checkin }) {
  return (
    <section className="mt-8 space-y-4">
      <ol className="space-y-3">
        <ChatBubble
          role="user"
          text={`${RATINGS[checkin.rating - 1].label} week (${checkin.rating}/5).${checkin.journal ? ` ${checkin.journal}` : ""}`}
        />
        {checkin.feedback && <ChatBubble role="assistant" text={checkin.feedback} />}
      </ol>
      <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
        Your next weeks are being rebuilt from this check-in. You&apos;ll get a notification when they&apos;re ready.
      </p>
    </section>
  );
}
