"use client";

import { Loader2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoMark } from "@/components/logo";
import { ApiError, errorMessage } from "@/lib/api/errors";
import { useAuth } from "@/lib/auth/auth-context";
import { isSafeAppPath } from "@/lib/safe-path";

// Where to go after signing in: the ?next= page (only same-site paths, so a
// crafted link can't bounce users to another website), or the goals list.
function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  return isSafeAppPath(next) ? next : "/goals";
}

// Turns the API's error into something to show next to the form.
function describe(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "INVALID_CREDENTIALS") return "That email and password don't match.";
    if (error.code === "EMAIL_TAKEN") return "An account with this email already exists. Try signing in.";
    if (error.code === "RATE_LIMITED") return "Too many attempts. Please wait a minute and try again.";
    if (error.code === "VALIDATION_FAILED") return error.fieldErrors.join(". ") || error.message;
  }
  return errorMessage(error);
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { token, login, register } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A sign-in that takes this long is almost always the API waking up.
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), 5_000);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  // Already signed in: skip the form.
  useEffect(() => {
    if (token) router.replace(nextPath());
  }, [token, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    setPending(true);
    setError(null);
    try {
      if (mode === "login") await login(email, password);
      else await register({ name: String(form.get("name") ?? ""), email, password });
      router.replace(nextPath());
    } catch (err) {
      setError(describe(err));
      setPending(false);
    }
  }

  const isLogin = mode === "login";
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-16">
      <Card className="w-full max-w-sm shadow-xl shadow-primary/5">
        <CardHeader>
          <LogoMark className="mb-2 size-10" />
          <CardTitle className="font-display text-3xl">{isLogin ? "Welcome back" : "Start your route"}</CardTitle>
          <CardDescription>Goals that adapt when life happens.</CardDescription>
        </CardHeader>
        <form onSubmit={onSubmit}>
          <CardContent className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" autoComplete="name" required maxLength={80} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                required
                minLength={isLogin ? 1 : 8}
                maxLength={72}
              />
              {!isLogin && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
            </div>
            {slow && (
              <p role="status" className="text-sm text-muted-foreground">
                Waking the server up. After a quiet spell this takes up to a minute; you only wait once.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </CardContent>
          <CardFooter className="mt-6 flex flex-col gap-3">
            <Button type="submit" className="w-full" disabled={pending}>
              {pending && <Loader2Icon className="animate-spin" />}
              {isLogin ? "Sign in" : "Create account"}
            </Button>
            <p className="text-sm text-muted-foreground">
              {isLogin ? "New to Replan? " : "Already have an account? "}
              <Link href={isLogin ? "/register" : "/login"} className="font-medium text-primary hover:underline">
                {isLogin ? "Create an account" : "Sign in"}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
