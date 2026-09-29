"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { type FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usersApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import type { User } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/auth-context";

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;
  // Keyed by user so the form starts from fresh values after saving.
  return <SettingsForm key={user.id + user.timezone + user.name + user.emailOptOut} user={user} />;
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
                    <button type="button" className="text-primary hover:underline" onClick={() => setTimezone(browserTimezone)}>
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
