import { useSyncExternalStore } from "react";
import { ApiError } from "@/lib/api/errors";

// A tiny global store for "a request hit a usage limit". Any failing call can
// report it; the one <UsageLimitDialog> in the layout shows it. Kept outside
// React state so non-component code (the query client) can trigger it.
let current: ApiError | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function isUsageLimit(error: unknown): error is ApiError {
  return error instanceof ApiError && error.code === "RATE_LIMITED";
}

// Returns true if the error was a usage limit (and is now being shown).
export function reportUsageLimit(error: unknown): boolean {
  if (!isUsageLimit(error)) return false;
  current = error;
  emit();
  return true;
}

export function dismissUsageLimit() {
  current = null;
  emit();
}

export function useUsageLimit(): ApiError | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => null,
  );
}

// Which limit was hit, from the error's details.
export function limitName(error: ApiError): string {
  return (error.details as { limit?: string } | undefined)?.limit ?? "global";
}
