import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import { todayIn } from "@/lib/format";
import { dismissUsageLimit, limitName, reportUsageLimit, useUsageLimit } from "./usage-limit";

const rateLimited = (limit: string) =>
  new ApiError({
    statusCode: 429,
    code: "RATE_LIMITED",
    message: "Too many",
    details: { limit, retryAfterSeconds: 60 },
  });

describe("usage limit store", () => {
  it("shows a rate-limit error to the dialog, and clears it", () => {
    const { result } = renderHook(() => useUsageLimit());

    act(() => {
      expect(reportUsageLimit(rateLimited("aiDaily"))).toBe(true);
    });
    expect(result.current && limitName(result.current)).toBe("aiDaily");

    act(() => dismissUsageLimit());
    expect(result.current).toBeNull();
  });

  it("ignores every other kind of error", () => {
    const { result } = renderHook(() => useUsageLimit());

    act(() => {
      expect(reportUsageLimit(new ApiError({ statusCode: 502, code: "AI_INVALID_OUTPUT", message: "x" }))).toBe(false);
      expect(reportUsageLimit(new Error("boom"))).toBe(false);
    });
    expect(result.current).toBeNull();
  });
});

describe("todayIn", () => {
  it("returns a YYYY-MM-DD date for any timezone", () => {
    expect(todayIn("UTC")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Kiritimati (UTC+14) and Pago Pago (UTC-11) are 25 hours apart, so their
    // dates always differ by one or two days.
    const ahead = Date.parse(todayIn("Pacific/Kiritimati"));
    const behind = Date.parse(todayIn("Pacific/Pago_Pago"));
    expect((ahead - behind) / 86_400_000).toBeGreaterThanOrEqual(1);
  });
});
