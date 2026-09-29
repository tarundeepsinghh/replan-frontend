"use client";

import { useQuery } from "@tanstack/react-query";
import { ChatBubble } from "@/components/chat-bubble";
import { LoadError } from "@/components/query-state";
import { Skeleton } from "@/components/ui/skeleton";
import { goalsApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";

// The conversation that set this goal up: what you said, what the coach
// asked. Read-only; a useful reminder of why the plan looks the way it does.
export function ConversationPanel({ goalId }: { goalId: string }) {
  const conversation = useQuery({
    queryKey: queryKeys.conversation(goalId),
    queryFn: ({ signal }) => goalsApi.conversation(goalId, signal),
    staleTime: Infinity, // it never changes
  });

  if (conversation.isPending) return <Skeleton className="h-48 w-full" />;
  if (conversation.isError) {
    return <LoadError error={conversation.error} onRetry={() => void conversation.refetch()} />;
  }

  const { messages, startedAt } = conversation.data;
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">This goal was set up before conversations were kept.</p>;
  }
  return (
    <div className="max-w-2xl space-y-4">
      <p className="font-mono text-[11px] tracking-[0.18em] text-muted-foreground uppercase">
        Set up on {new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(startedAt))}
      </p>
      <ol className="space-y-3">
        {messages.map((message, i) => (
          <ChatBubble key={i} role={message.role} text={message.content} />
        ))}
      </ol>
    </div>
  );
}
