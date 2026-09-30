"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon, MessageSquarePlusIcon, SendIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { CharCount } from "@/components/char-count";
import { ChatBubble } from "@/components/chat-bubble";
import { LoadError } from "@/components/query-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { goalsApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { Goal } from "@/lib/api/types";
import { TEXT_LIMITS } from "@/lib/limits";
import { refreshGoal } from "@/lib/hooks/use-task-actions";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });

// The goal's chat history: the conversation that set it up, then any "new
// conversations" since. Starting one tells the coach what has changed; the
// plan is rebuilt around it and the exchange is kept here.
export function ConversationPanel({ goal }: { goal: Goal }) {
  const queryClient = useQueryClient();
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const conversation = useQuery({
    queryKey: queryKeys.conversation(goal.id),
    queryFn: ({ signal }) => goalsApi.conversation(goal.id, signal),
  });

  const send = useMutation({
    mutationFn: (message: string) => goalsApi.continueConversation(goal.id, message),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.conversation(goal.id), updated);
      setDraft("");
      setComposing(false);
      await refreshGoal(queryClient, goal.id);
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim().length >= 2) send.mutate(draft.trim());
  }

  if (conversation.isPending) return <Skeleton className="h-48 w-full" />;
  if (conversation.isError) {
    return <LoadError error={conversation.error} onRetry={() => void conversation.refetch()} />;
  }

  const { messages, startedAt } = conversation.data;
  return (
    <div className="max-w-2xl space-y-4">
      <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
        Set up on {dateFormat.format(new Date(startedAt))}
      </p>
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">This goal was set up before conversations were kept.</p>
      ) : (
        <ol className="space-y-3">
          {messages.map((message, i) =>
            message.role === "divider" ? (
              <li key={i} className="flex items-center gap-3 py-2" aria-label="New conversation">
                <span className="h-px flex-1 bg-border" />
                <span className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
                  New conversation{message.at ? ` · ${dateFormat.format(new Date(message.at))}` : ""}
                </span>
                <span className="h-px flex-1 bg-border" />
              </li>
            ) : (
              <ChatBubble key={i} role={message.role} text={message.content} />
            ),
          )}
          {send.isPending && (
            <>
              <ChatBubble role="user" text={send.variables} />
              <ChatBubble role="assistant" text="Rebuilding your plan around that…" typing />
            </>
          )}
        </ol>
      )}

      {goal.status !== "ACTIVE" ? (
        <p className="text-sm text-muted-foreground">Resume the goal to start a new conversation about it.</p>
      ) : composing ? (
        <form onSubmit={submit} className="space-y-2 rounded-2xl border bg-card p-4">
          <p className="font-display text-lg">What has changed?</p>
          <Textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. I started a new job and only have weekends now"
            maxLength={TEXT_LIMITS.conversationMessage}
            disabled={send.isPending}
            className="max-h-[40vh] overflow-y-auto"
          />
          <CharCount value={draft} max={TEXT_LIMITS.conversationMessage} />
          {send.isError && (
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(send.error)}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setComposing(false)} disabled={send.isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={draft.trim().length < 2 || send.isPending}>
              {send.isPending ? <Loader2Icon className="animate-spin" /> : <SendIcon />}
              {send.isPending ? "Rebuilding…" : "Send and rebuild plan"}
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setComposing(true)}>
          <MessageSquarePlusIcon /> New conversation
        </Button>
      )}
    </div>
  );
}
