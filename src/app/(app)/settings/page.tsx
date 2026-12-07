"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellIcon, GaugeIcon, Loader2Icon } from "lucide-react";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { notificationsApi, usersApi } from "@/lib/api/endpoints";
import { Progress } from "@/components/ui/progress";
import { disablePush, enablePush, type PushState, pushState } from "@/lib/push";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-context";

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;
  // Keyed by user so the form starts from fresh values after saving.
  return (
    <>
      <SettingsForm key={user.id + user.timezone + user.name + user.emailOptOut} user={user} />
      <div className="mx-auto -mt-4 w-full max-w-xl space-y-6 px-4 pb-10">
        <PushSettings />
        <UsageCard />
      </div>
    </>
  );
}

const PUSH_TEXT: Record<PushState, string> = {
  on: "On for this browser. Reminders, check-ins and plan updates arrive even when Replan isn't open.",
  off: "Get reminders and plan updates as notifications from your browser, even when Replan isn't open.",
  denied: "Blocked for this site. Allow notifications in your browser's site settings, then come back.",
  unavailable: "Browser notifications aren't set up on this server yet (it needs VAPID keys).",
  unsupported: "This browser doesn't support notifications.",
};

function PushSettings() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void pushState().then(setState);
  }, []);

  async function toggle() {
    setBusy(true);
    try {
      setState(state === "on" ? await disablePush() : await enablePush());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    await notificationsApi.test().catch((error: unknown) => toast.error(errorMessage(error)));
    toast.success("Sent. It should appear in a moment.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellIcon className="size-5 text-primary" aria-hidden /> Browser notifications
        </CardTitle>
        <CardDescription>{state ? PUSH_TEXT[state] : "Checking…"}</CardDescription>
      </CardHeader>
      {(state === "on" || state === "off") && (
        <CardFooter className="gap-2">
          <Button variant={state === "on" ? "outline" : "default"} onClick={() => void toggle()} disabled={busy}>
            {busy && <Loader2Icon className="animate-spin" />}
            {state === "on" ? "Turn off" : "Turn on"}
          </Button>
          {state === "on" && (
            <Button variant="ghost" onClick={() => void test()}>
              Send a test
            </Button>
          )}
        </CardFooter>
      )}
    </Card>
  );
}

function UsageCard() {
  const usage = useQuery({ queryKey: queryKeys.usage, queryFn: ({ signal }) => usersApi.usage(signal) });
  const ai = usage.data?.ai;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GaugeIcon className="size-5 text-primary" aria-hidden /> Your AI allowance today
        </CardTitle>
        <CardDescription>
          Planning, onboarding chats, task alternatives and check-in replies each use one request. Replan runs on a free
          AI plan shared by everyone, so at busy times it may ask you to try again later, even with allowance left.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {ai ? (
          <>
            <div className="flex justify-between font-mono text-xs">
              <span>
                {ai.used} of {ai.limit} used
              </span>
              <span className="text-muted-foreground">
                resets{" "}
                {new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" }).format(
                  new Date(ai.resetsAt),
                )}
              </span>
            </div>
            <Progress value={(ai.used / ai.limit) * 100} aria-label="AI usage today" />
          </>
        ) : (
          <div className="h-6" />
        )}
      </CardContent>
    </Card>
  );
}

function SettingsForm({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.timezone);
  const [emailOptOut, setEmailOptOut] = useState(user.emailOptOut);
  const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timezones = useMemo(() => Intl.supportedValuesOf("timeZone"), []);

  const save = useMutation({
    mutationFn: () => usersApi.update({ name: name.trim(), timezone, emailOptOut }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(queryKeys.me, updated);
      // "Today" depends on the timezone, so task lists may change.
      await queryClient.invalidateQueries({ queryKey: queryKeys.today });
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      toast.success("Settings saved");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <form onSubmit={submit}>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <select
                id="timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Decides what &ldquo;today&rdquo; means for your tasks.
                {timezone !== browserTimezone && (
                  <>
                    {" "}
                    Your device says{" "}
                    <button
                      type="button"
                      className="text-primary hover:underline"
                      onClick={() => setTimezone(browserTimezone)}
                    >
                      {browserTimezone}
                    </button>
                    .
                  </>
                )}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Checkbox
                id="email-opt-out"
                checked={!emailOptOut}
                onCheckedChange={(checked) => setEmailOptOut(!checked)}
              />
              <div className="space-y-1">
                <Label htmlFor="email-opt-out">Reminder emails</Label>
                <p className="text-xs text-muted-foreground">
                  Weekly check-in prompts, and a nudge if you haven&apos;t been around for a few days.
                </p>
              </div>
            </div>
          </CardContent>
          <CardFooter className="mt-6">
            <Button type="submit" disabled={save.isPending || !name.trim()}>
              {save.isPending && <Loader2Icon className="animate-spin" />}
              Save
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
