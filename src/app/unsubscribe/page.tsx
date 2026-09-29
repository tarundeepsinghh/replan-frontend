"use client";

import { useMutation } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { emailActionsApi } from "@/lib/api/endpoints";
import { errorMessage } from "@/lib/api/errors";

// "Stop these emails" from any Replan email. One click, no login: the signed
// token in the link says who it is.
export default function UnsubscribePage() {
  return (
    <Suspense>
      <Unsubscribe />
    </Suspense>
  );
}

function Unsubscribe() {
  const token = useSearchParams().get("token") ?? "";
  const unsubscribe = useMutation({ mutationFn: () => emailActionsApi.unsubscribe(token) });

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-16">
      <LogoMark className="size-10" />
      <Card>
        <CardHeader>
          <CardTitle className="font-display text-2xl">
            {unsubscribe.isSuccess ? "You won't get reminder emails any more" : "Stop reminder emails?"}
          </CardTitle>
          <CardDescription>
            {unsubscribe.isSuccess
              ? "In-app notifications keep working. You can turn emails back on in Settings."
              : unsubscribe.isError
                ? errorMessage(unsubscribe.error)
                : "Check-in reminders and nudges when a goal goes quiet. You can turn them back on any time in Settings."}
          </CardDescription>
        </CardHeader>
        <CardFooter className="gap-2">
          {unsubscribe.isSuccess ? (
            <Button asChild>
              <Link href="/goals">Go to my goals</Link>
            </Button>
          ) : (
            <Button onClick={() => unsubscribe.mutate()} disabled={!token || unsubscribe.isPending}>
              {unsubscribe.isPending && <Loader2Icon className="animate-spin" />}
              Stop emails
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
