"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth/auth-context";

// Wraps every page that needs a login. The token lives in the browser, so
// this check runs client-side; the API enforces auth on its own regardless
// (this only decides what to render).
export function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (token === null) {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [token, router]);

  if (!token) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-4 px-4 py-10" aria-busy>
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  return <>{children}</>;
}
