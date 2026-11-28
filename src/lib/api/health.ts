import { API_ORIGIN } from "@/lib/env";

// Mirrors the backend's HealthReport.
export interface HealthReport {
  status: "ok" | "error";
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  checks: Record<string, { status: "up" | "down"; latencyMs: number }>;
}

// /health lives outside /api/v1 and answers 503 (with the same JSON body)
// when a dependency is down, so it bypasses apiRequest, which would treat the
// 503 as an error and throw away the report.
export async function fetchHealth(signal?: AbortSignal): Promise<HealthReport> {
  const response = await fetch(`${API_ORIGIN}/health`, {
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(5_000)]) : AbortSignal.timeout(5_000),
  });
  return (await response.json()) as HealthReport;
}

// The free API host sleeps after 15 idle minutes and takes up to a minute to
// wake. Pinging it as soon as any page loads starts that while the visitor is
// still reading or typing, instead of on their first click. Once per tab; a
// failed ping may be retried by the next page load.
let waking: Promise<unknown> | null = null;

export function wakeApi(): void {
  waking ??= fetch(`${API_ORIGIN}/health`, { signal: AbortSignal.timeout(90_000) }).catch(() => {
    waking = null;
  });
}
