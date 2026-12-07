"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2Icon,
  Loader2Icon,
  MoreHorizontalIcon,
  PauseIcon,
  PlayIcon,
  RefreshCwIcon,
  XCircleIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { goalsApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { TEXT_LIMITS } from "@/lib/limits";
import type { Goal } from "@/lib/api/types";
import { refreshGoal } from "@/lib/hooks/use-task-actions";

type Dialogs = "replan" | "pause" | "abandon" | null;

export function GoalActions({ goal }: { goal: Goal }) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialogs>(null);
  const [reason, setReason] = useState("");
  const [weeks, setWeeks] = useState("2");

  const done = (message: string) => async () => {
    toast.success(message);
    setDialog(null);
    setReason("");
    await refreshGoal(queryClient, goal.id);
  };
  const failed = (error: unknown) => toast.error(errorMessage(error));

  const replan = useMutation({
    mutationFn: () => goalsApi.replan(goal.id, reason.trim() || undefined),
    onSuccess: (plan) => done(`Plan updated (version ${plan.version})`)(),
    onError: failed,
  });
  const pause = useMutation({
    mutationFn: () => goalsApi.pause(goal.id, Number(weeks)),
    onSuccess: done("Goal paused"),
    onError: failed,
  });
  const resume = useMutation({
    mutationFn: () => goalsApi.resume(goal.id),
    onSuccess: done("Welcome back"),
    onError: failed,
  });
  const complete = useMutation({
    mutationFn: () => goalsApi.complete(goal.id),
    onSuccess: done("Goal achieved. Well done!"),
    onError: failed,
  });
  const abandon = useMutation({
    mutationFn: () => goalsApi.abandon(goal.id),
    onSuccess: done("Goal stopped"),
    onError: failed,
  });

  const active = goal.status === "ACTIVE";
  const open = active || goal.status === "PAUSED";

  return (
    <>
      <div className="flex items-center gap-2">
        {active && (
          <Button variant="outline" onClick={() => setDialog("replan")}>
            <RefreshCwIcon /> Rethink my plan
          </Button>
        )}
        {goal.status === "PAUSED" && (
          <Button onClick={() => resume.mutate()} disabled={resume.isPending}>
            <PlayIcon /> Resume
          </Button>
        )}
        {open && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="More goal actions">
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {active && (
                <DropdownMenuItem onSelect={() => setDialog("pause")}>
                  <PauseIcon /> Pause for a while
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => complete.mutate()}>
                <CheckCircle2Icon /> Mark as achieved
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setDialog("abandon")} className="text-destructive">
                <XCircleIcon /> Stop this goal
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <Dialog open={dialog === "replan"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rethink my plan</DialogTitle>
            <DialogDescription>
              The rest of your plan is rebuilt from where you are now, using how the last weeks actually went. Your
              current plan is kept in the history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="replan-reason">What has changed? (optional)</Label>
            <Textarea
              id="replan-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Work got busy, I only have evenings now"
              maxLength={TEXT_LIMITS.replanReason}
              className="max-h-[40vh] overflow-y-auto"
            />
          </div>
          <DialogFooter>
            <Button onClick={() => replan.mutate()} disabled={replan.isPending}>
              {replan.isPending && <Loader2Icon className="animate-spin" />}
              {replan.isPending ? "Rebuilding… (can take a few minutes)" : "Rebuild my plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === "pause"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pause this goal</DialogTitle>
            <DialogDescription>
              No reminders while it&apos;s paused. Resume whenever you&apos;re ready.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Pause for</Label>
            <Select value={weeks} onValueChange={setWeeks}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 6, 8].map((w) => (
                  <SelectItem key={w} value={String(w)}>
                    {w} week{w > 1 ? "s" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button onClick={() => pause.mutate()} disabled={pause.isPending}>
              Pause
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "abandon"} onOpenChange={(o) => !o && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stop this goal?</AlertDialogTitle>
            <AlertDialogDescription>
              It moves to your finished goals and its history is kept. If life just got busy, pausing might fit better.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={() => abandon.mutate()}>Stop goal</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
