"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellIcon, BellRingIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { notificationsApi } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type { AppNotification } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-context";
import { relativeTime } from "@/lib/format";
import { enablePush, type PushState, pushState } from "@/lib/push";
import { isSafeAppPath } from "@/lib/safe-path";
import { cn } from "@/lib/utils";

const PUSH_MESSAGES: Partial<Record<PushState, string>> = {
  on: "Browser notifications are on",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings.",
  unavailable: "Browser notifications aren't set up on this server yet.",
  unsupported: "This browser doesn't support notifications.",
};

// The bell in the header: the in-app inbox, refreshed every minute, with a
// one-click way to also get these as browser notifications.
export function NotificationBell() {
  const { token } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [push, setPush] = useState<PushState | null>(null);
  const inbox = useQuery({
    queryKey: queryKeys.inbox,
    queryFn: ({ signal }) => notificationsApi.inbox(signal),
    enabled: Boolean(token),
    refetchInterval: 60_000,
  });

  useEffect(() => {
    void pushState().then(setPush);
  }, []);

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.inbox });
  const read = useMutation({ mutationFn: notificationsApi.read, onSettled: refresh });
  const readAll = useMutation({ mutationFn: notificationsApi.readAll, onSettled: refresh });

  function open(n: AppNotification) {
    if (!n.read) read.mutate(n.id);
    if (isSafeAppPath(n.link)) router.push(n.link);
  }

  async function turnOnPush() {
    const state = await enablePush().catch(() => "unavailable" as const);
    setPush(state);
    const message = PUSH_MESSAGES[state];
    if (state === "on") toast.success(message);
    else if (message) toast.error(message);
  }

  if (!token) return null;
  const unread = inbox.data?.unreadCount ?? 0;
  const items = inbox.data?.items ?? [];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        >
          {unread ? <BellRingIcon /> : <BellIcon />}
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] leading-4 text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2">
          <DropdownMenuLabel className="p-0 font-display text-base">Notifications</DropdownMenuLabel>
          {unread > 0 && (
            <button type="button" className="text-xs text-primary hover:underline" onClick={() => readAll.mutate()}>
              Mark all read
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Nothing yet. We&apos;ll keep you posted.
            </p>
          ) : (
            items.map((n) => (
              <DropdownMenuItem
                key={n.id}
                onSelect={() => open(n)}
                className={cn("flex flex-col items-start gap-0.5 rounded-none px-3 py-2.5", !n.read && "bg-primary/5")}
              >
                <span className="flex w-full items-start gap-2">
                  {!n.read && <span aria-label="Unread" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />}
                  <span className="flex-1 text-sm font-medium">{n.title}</span>
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{n.body}</span>
                <span className="font-mono text-[10px] text-muted-foreground uppercase">
                  {relativeTime(n.createdAt)}
                </span>
              </DropdownMenuItem>
            ))
          )}
        </div>
        {push === "off" && (
          <>
            <DropdownMenuSeparator className="m-0" />
            <div className="p-2">
              <Button variant="secondary" size="sm" className="w-full" onClick={() => void turnOnPush()}>
                Get these as browser notifications
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
