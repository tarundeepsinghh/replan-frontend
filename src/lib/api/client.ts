import { API_BASE } from "@/lib/env";
import { tokenStore } from "@/lib/auth/token-store";
import { ApiError, CLIENT_ERROR_CODES, isApiErrorBody } from "./errors";

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export interface RequestOptions {
  body?: unknown;
  // Cancel the request, e.g. when the component that asked for it unmounts.
  // TanStack Query passes one in automatically.
  signal?: AbortSignal;
  // Give up after this long. AI calls pass a longer timeout.
  timeoutMs?: number;
  // Send the bearer token (default). Login and register turn it off.
  auth?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;

// What to do when the API says the token is missing or expired. The auth
// module registers this (clear the token, go to /login); keeping it a
// callback means this file doesn't depend on the router.
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function buildHeaders(auth: boolean, extra?: Record<string, string>): Headers {
  const headers = new Headers(extra);
  if (auth) {
    const token = tokenStore.get();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

export interface SentRequest {
  response: Response;
  // Stops the timeout. A fetch's abort signal also cancels reading the body,
  // so a stream clears it as soon as the response starts; a JSON call clears
  // it once the whole body has been read.
  clearTimeout: () => void;
}

// Combines the caller's cancel signal with a timeout, and turns every way a
// fetch can fail into an ApiError, so callers only ever handle one error type.
export async function sendRequest(
  method: HttpMethod,
  path: string,
  { body, signal, timeoutMs = DEFAULT_TIMEOUT_MS, auth = true }: RequestOptions,
  accept: string,
): Promise<SentRequest> {
  const headers = buildHeaders(auth, { Accept: accept });
  if (body !== undefined) headers.set("Content-Type", "application/json");

  const timeout = new AbortController();
  const timer = setTimeout(
    () => timeout.abort(new DOMException("The request timed out", "TimeoutError")),
    timeoutMs,
  );
  const stopTimer = () => clearTimeout(timer);

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal ? AbortSignal.any([timeout.signal, signal]) : timeout.signal,
    });
  } catch (err) {
    stopTimer();
    throw toClientError(err);
  }

  if (!response.ok) {
    if (response.status === 401 && auth) onUnauthorized?.();
    const error = await toApiError(response);
    stopTimer();
    throw error;
  }
  return { response, clearTimeout: stopTimer };
}

// Makes a JSON request and returns the parsed body.
export async function apiRequest<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { response, clearTimeout: done } = await sendRequest(method, path, options, "application/json");
  try {
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  } catch (err) {
    throw isAbort(err)
      ? toClientError(err)
      : new ApiError({
          statusCode: response.status,
          code: CLIENT_ERROR_CODES.BAD_RESPONSE,
          message: "The server sent a response we couldn't read.",
        });
  } finally {
    done();
  }
}

function isAbort(err: unknown): boolean {
  const name = typeof err === "object" && err !== null && "name" in err ? String(err.name) : "";
  return name === "TimeoutError" || name === "AbortError";
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, "body">) =>
    apiRequest<T>("GET", path, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>("POST", path, { ...options, body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>("PATCH", path, { ...options, body }),
  delete: <T>(path: string, options?: Omit<RequestOptions, "body">) =>
    apiRequest<T>("DELETE", path, options),
};

// fetch rejects (rather than resolving with an error status) only when no
// response arrived: a timeout, a cancel, or a network failure.
//
// Checks the error's name rather than `instanceof DOMException`: the error may
// come from a different JavaScript realm (an iframe, a test environment),
// where instanceof is false even for a genuine DOMException.
function toClientError(err: unknown): ApiError {
  const name =
    typeof err === "object" && err !== null && "name" in err ? String(err.name) : undefined;
  if (name === "TimeoutError") {
    return new ApiError({
      statusCode: 0,
      code: CLIENT_ERROR_CODES.TIMEOUT,
      message: "The request timed out.",
    });
  }
  if (name === "AbortError") {
    return new ApiError({
      statusCode: 0,
      code: CLIENT_ERROR_CODES.ABORTED,
      message: "The request was cancelled.",
    });
  }
  return new ApiError({
    statusCode: 0,
    code: CLIENT_ERROR_CODES.NETWORK_ERROR,
    message: "Could not reach the server.",
  });
}

// The backend always sends an ApiErrorBody, but a proxy or gateway in between
// (Railway's edge, for example) may answer with HTML, so fall back safely.
async function toApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isApiErrorBody(body)) return new ApiError(body);
  return new ApiError({
    statusCode: response.status,
    code: `HTTP_${response.status}`,
    message: `Request failed (${response.status}).`,
  });
}
