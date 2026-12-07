"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { notesApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { Note } from "@/lib/api/types";
import { relativeTime } from "@/lib/format";

// A journal for the goal. The planner reads recent notes whenever the plan
// is rebuilt, so "my knee hurts" here makes the next plan gentler.
export function NotesPanel({ goalId }: { goalId: string }) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const notes = useQuery({ queryKey: queryKeys.notes(goalId), queryFn: ({ signal }) => notesApi.list(goalId, signal) });

  const add = useMutation({
    mutationFn: (content: string) => notesApi.add(goalId, content),
    onSuccess: (note) => {
      queryClient.setQueryData<Note[]>(queryKeys.notes(goalId), (old) => [note, ...(old ?? [])]);
      setDraft("");
      toast.success("Saved");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) add.mutate(draft.trim());
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-2">
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="How is it going? Anything the plan should know about?"
          maxLength={2000}
        />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Notes can&apos;t be edited later; they help future plans fit you.
          </p>
          <Button type="submit" size="sm" disabled={!draft.trim() || add.isPending}>
            Add note
          </Button>
        </div>
      </form>

      {notes.isPending ? (
        <Skeleton className="h-24 w-full" />
      ) : notes.isError ? (
        <LoadError error={notes.error} onRetry={() => void notes.refetch()} />
      ) : notes.data.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notes yet.</p>
      ) : (
        <ul className="space-y-3">
          {notes.data.map((note) => (
            <li key={note.id} className="rounded-lg border p-3">
              <p className="text-sm whitespace-pre-wrap">{note.content}</p>
              <p className="mt-1 text-xs text-muted-foreground">{relativeTime(note.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
