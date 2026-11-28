"use client";

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { type ReactNode, useEffect } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { UsageLimitDialog } from "@/components/usage-limit-dialog";
import { ApiError } from "@/lib/api/errors";
import { wakeApi } from "@/lib/api/health";
import { AuthProvider } from "@/lib/auth/auth-context";
import { reportUsageLimit } from "@/lib/usage-limit";

// Retrying a 4xx is pointless (the request itself is wrong, or the user isn't
// allowed), so only retry failures that might succeed next time: network
// errors, timeouts and 5xx. At most twice.
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failureCount < 2;
}

function makeQueryClient() {
  return new QueryClient({
    // Any request, anywhere in the app, that hits a usage limit opens the
    // usage-limit dialog. Pages don't need to handle 429s themselves.
    queryCache: new QueryCache({ onError: reportUsageLimit }),
    mutationCache: new MutationCache({ onError: reportUsageLimit }),
    defaultOptions: {
      queries: {
        // Data counts as fresh for 30s: switching tabs or remounting a
        // component within that window reuses the cache instead of refetching.
        staleTime: 30_000,
        retry: shouldRetry,
      },
      // A retried POST could create something twice, so mutations never retry.
      mutations: { retry: false },
    },
  });
}

// One client per server render (so users never share a cache) and one for the
// lifetime of the browser tab. This follows the Next.js TanStack Query guide.
let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  useEffect(wakeApi, []);

  return (
    <QueryClientProvider client={getQueryClient()}>
      {/* Adds the "dark" class to <html>; follows the OS until the user picks. */}
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <AuthProvider>
          <TooltipProvider>
            {children}
            <Toaster richColors closeButton />
            <UsageLimitDialog />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
