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
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case CLIENT_ERROR_CODES.NETWORK_ERROR:
        return "Can't reach Replan right now. Check your connection and try again.";
      case CLIENT_ERROR_CODES.TIMEOUT:
        return "That took too long. Please try again.";
      default:
        return error.message;
    }
  }
  return "Something went wrong. Please try again.";
}
