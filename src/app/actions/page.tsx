"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { emailActionsApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";
import type { EmailActionPreview } from "@/lib/api/types";

// Where the buttons in re-engagement emails lead. It shows what will happen
// and waits for a click: email security scanners open every link in a
// message, and must not be able to pause or archive someone's goal.
const COPY: Record<
  EmailActionPreview["action"],
  { title: (g: string) => string; body: string; button: string; done: string }
> = {
  replan: {
    title: (g) => `Re-plan "${g}" from where you are?`,
    body: "The rest of your plan is rebuilt lighter, with small wins first, starting today.",
    button: "Re-plan lighter",
    done: "Your plan has been rebuilt. Welcome back.",
  },
  pause: {
    title: (g) => `Pause "${g}" for two weeks?`,
    body: "No reminders until then. It resumes by itself, or earlier whenever you like.",
    button: "Pause for 2 weeks",
    done: "Paused. Enjoy the breathing room.",
  },
  archive: {
    title: (g) => `Let "${g}" go?`,
    body: "It moves to your finished goals, with its history kept. No more emails about it.",
    button: "Let it go",
    done: "Done. Letting go of a goal is a decision too.",
  },
};

export default function ActionsPage() {
  return (
    <Suspense
      fallback={
        <Frame>
          <Skeleton className="h-40 w-full" />
        </Frame>
      }
    >
      <Action />
    </Suspense>
  );
}

function Action() {
  const token = useSearchParams().get("token") ?? "";
  const preview = useQuery({
    queryKey: ["email-action", token],
    queryFn: () => emailActionsApi.preview(token),
    enabled: Boolean(token),
    retry: false,
  });
  const perform = useMutation({ mutationFn: () => emailActionsApi.perform(token) });

  if (!token)
    return (
      <Frame>
        <Problem message="This link is incomplete." />
      </Frame>
    );
  if (preview.isPending)
    return (
      <Frame>
        <Skeleton className="h-40 w-full" />
      </Frame>
    );
  if (preview.isError)
    return (
      <Frame>
        <Problem message={errorMessage(preview.error)} />
      </Frame>
    );

  const copy = COPY[preview.data.action];
  if (perform.isSuccess) {
    return (
      <Frame>
        <Card>
          <CardHeader>
            <CheckCircle2Icon className="mb-2 size-8 text-moss" aria-hidden />
            <CardTitle className="font-display text-2xl">{copy.done}</CardTitle>
          </CardHeader>
          <CardFooter>
            <Button asChild>
              <Link href={`/goals/${perform.data.goalId}`}>Open the goal</Link>
            </Button>
          </CardFooter>
        </Card>
      </Frame>
    );
  }

  return (
    <Frame>
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl">{copy.title(preview.data.goalTitle)}</CardTitle>
          <CardDescription>{copy.body}</CardDescription>
        </CardHeader>
        {perform.isError && (
          <CardContent>
            <p role="alert" className="text-sm text-destructive">
              {errorMessage(perform.error)}
            </p>
          </CardContent>
        )}
        <CardFooter className="gap-2">
          <Button onClick={() => perform.mutate()} disabled={perform.isPending}>
            {perform.isPending && <Loader2Icon className="animate-spin" />}
            {copy.button}
          </Button>
          <Button asChild variant="ghost">
            <Link href="/goals">Not now</Link>
          </Button>
        </CardFooter>
      </Card>
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-16">
      <LogoMark className="size-10" />
      {children}
    </div>
  );
}

function Problem({ message }: { message: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display text-2xl">This link can&apos;t be used</CardTitle>
        <CardDescription>{message} You can do the same thing from the goal page.</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button asChild>
          <Link href="/goals">Go to my goals</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
