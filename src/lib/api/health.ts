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
