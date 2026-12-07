"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon, SparklesIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { tasksApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import type { Suggestion, Task } from "@/lib/api/types";
import { minutes } from "@/lib/format";
import { refreshGoal } from "@/lib/hooks/use-task-actions";
import { cn } from "@/lib/utils";

const QUICK_REASONS = ["Too hard right now", "Takes too long", "Not relevant for me", "I can't do it this week"];

// "This task doesn't work for me": tell us why, pick one of three AI
// alternatives, and the task is swapped. The original is kept server-side,
// so future suggestions learn what doesn't work for this user.
export function FlagTaskDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);

  const reset = () => {
    setReason("");
    setSuggestions(null);
    setChosen(null);
  };

  const flag = useMutation({
    mutationFn: () => tasksApi.flag(task.id, reason.trim()),
    onSuccess: (result) => setSuggestions(result.suggestions),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const replace = useMutation({
    mutationFn: (index: number) => tasksApi.replace(task.id, index),
    onSuccess: async () => {
      toast.success("Task updated");
      onOpenChange(false);
      reset();
      await refreshGoal(queryClient, task.goalId);
    },
    onError: (error) => {
      toast.error(errorMessage(error));
      // Suggestions expire after 30 minutes; start over for fresh ones.
      setSuggestions(null);
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Replace this task</DialogTitle>
          <DialogDescription className="line-clamp-2">&ldquo;{task.title}&rdquo;</DialogDescription>
        </DialogHeader>

        {!suggestions ? (
          <div className="space-y-3">
            <Label htmlFor="flag-reason">What&apos;s not working?</Label>
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((r) => (
                <Button
                  key={r}
                  type="button"
                  size="sm"
                  variant={reason === r ? "default" : "outline"}
                  onClick={() => setReason(r)}
                >
                  {r}
                </Button>
              ))}
            </div>
            <Textarea
              id="flag-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Or say it in your own words, e.g. I don't have access to a pool"
              maxLength={300}
            />
          </div>
        ) : (
          <div className="space-y-2" role="radiogroup" aria-label="Alternatives">
            {suggestions.map((s) => (
              <button
                key={s.index}
                type="button"
                role="radio"
                aria-checked={chosen === s.index}
                onClick={() => setChosen(s.index)}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transition-colors hover:bg-accent",
                  chosen === s.index && "border-primary bg-primary/5",
                )}
              >
                <p className="text-sm font-medium">{s.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {minutes(s.estimatedMinutes)} · {s.whyItMatters}
                </p>
              </button>
            ))}
          </div>
        )}

        <DialogFooter>
          {!suggestions ? (
            <Button onClick={() => flag.mutate()} disabled={reason.trim().length < 3 || flag.isPending}>
              {flag.isPending ? <Loader2Icon className="animate-spin" /> : <SparklesIcon />}
              {flag.isPending ? "Finding alternatives…" : "Suggest alternatives"}
            </Button>
          ) : (
            <Button
              onClick={() => chosen !== null && replace.mutate(chosen)}
              disabled={chosen === null || replace.isPending}
            >
              {replace.isPending && <Loader2Icon className="animate-spin" />}
              Use this one
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
