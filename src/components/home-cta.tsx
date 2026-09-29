"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth/auth-context";

export function HomeCta() {
  const { token } = useAuth();
  if (token === undefined) return <div className="h-10" />;
  return token ? (
    <Button asChild size="lg">
      <Link href="/goals">Go to my goals</Link>
    </Button>
  ) : (
    <div className="flex flex-wrap gap-3">
      <Button asChild size="lg">
        <Link href="/register">Get started</Link>
      </Button>
      <Button asChild size="lg" variant="outline">
        <Link href="/login">Sign in</Link>
      </Button>
    </div>
  );
}
