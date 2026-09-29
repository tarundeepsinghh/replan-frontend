// The JSON body the backend sends for every error (see the backend's
// ErrorResponseBody). `code` is stable and machine-readable; switch on it,
// never on `message`.
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
  timestamp?: string;
  path?: string;
}

// Codes the client produces itself, for failures where no response arrived.
export const CLIENT_ERROR_CODES = {
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  ABORTED: "ABORTED",
  BAD_RESPONSE: "BAD_RESPONSE",
} as const;

// Every failed API call throws this, whatever went wrong, so UI code handles
// one error type. `status` is 0 when no HTTP response was received.
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.name = "ApiError";
    this.status = body.statusCode;
    this.code = body.code;
    this.details = body.details;
    this.requestId = body.requestId;
  }

  // Validation failures carry one message per invalid field.
  get fieldErrors(): string[] {
    return Array.isArray(this.details)
      ? this.details.filter((d): d is string => typeof d === "string")
      : [];
  }
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ApiErrorBody).statusCode === "number" &&
    typeof (value as ApiErrorBody).code === "string" &&
    typeof (value as ApiErrorBody).message === "string"
  );
}

// A message that is safe and useful to show a user for any thrown value.
// Codes are stable; messages are ours, so the tone stays consistent.
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case CLIENT_ERROR_CODES.NETWORK_ERROR:
        return "Can't reach Replan right now. Check your connection and try again.";
      case CLIENT_ERROR_CODES.TIMEOUT:
        return "That took too long. Please try again.";
      // The AI answered, but its answer failed our checks. Nothing was saved.
      case "AI_INVALID_OUTPUT":
        return "The AI's answer didn't pass our quality checks, so nothing was saved. Your progress is kept; please try again.";
      case "AI_UNAVAILABLE":
        return "The AI is busy right now. Nothing was lost; please try again in a moment.";
      case "RATE_LIMITED":
        return rateLimitMessage(error);
      case "RATE_LIMITER_UNAVAILABLE":
        return "This feature is briefly unavailable. Please try again shortly.";
      default:
        return error.message;
    }
  }
  return "Something went wrong. Please try again.";
}

// Worth one automatic retry: the model's output varies from call to call,
// so an answer that failed validation often passes the second time.
export function isRetriableAiError(error: unknown): boolean {
  return error instanceof ApiError && (error.code === "AI_INVALID_OUTPUT" || error.code === "AI_UNAVAILABLE");
}

function rateLimitMessage(error: ApiError): string {
  const seconds = (error.details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds;
  if (!seconds) return "You've done that a lot recently. Please wait a little and try again.";
  const wait = seconds < 90 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;
  return `You've reached the limit for now. Try again in about ${wait}.`;
}
