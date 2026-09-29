import { describe, expect, it } from "vitest";
import { ApiError, errorMessage, isRetriableAiError } from "./errors";

const apiError = (code: string, details?: unknown) =>
  new ApiError({ statusCode: 502, code, message: "raw server message", details });

describe("errorMessage", () => {
  it("explains an AI answer that failed validation, and that nothing was saved", () => {
    const message = errorMessage(apiError("AI_INVALID_OUTPUT"));

    expect(message).toMatch(/quality checks/);
    expect(message).toMatch(/nothing was saved/);
  });

  it("turns a rate limit's retry delay into words", () => {
    expect(errorMessage(apiError("RATE_LIMITED", { retryAfterSeconds: 45 }))).toMatch(/about 45 seconds/);
    expect(errorMessage(apiError("RATE_LIMITED", { retryAfterSeconds: 1800 }))).toMatch(/about 30 minutes/);
  });

  it("falls back to the server's message for codes it doesn't know", () => {
    expect(errorMessage(apiError("GOAL_NOT_FOUND"))).toBe("raw server message");
  });

  it("never shows raw text for non-API errors", () => {
    expect(errorMessage(new TypeError("x is undefined"))).toBe("Something went wrong. Please try again.");
  });
});

describe("isRetriableAiError", () => {
  it("retries AI failures but not user errors", () => {
    expect(isRetriableAiError(apiError("AI_INVALID_OUTPUT"))).toBe(true);
    expect(isRetriableAiError(apiError("AI_UNAVAILABLE"))).toBe(true);
    expect(isRetriableAiError(apiError("GOAL_NOT_ACHIEVABLE"))).toBe(false);
    expect(isRetriableAiError(apiError("RATE_LIMITED"))).toBe(false);
  });
});
