import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tokenStore } from "@/lib/auth/token-store";
import { api, setUnauthorizedHandler } from "./client";
import { ApiError, errorMessage } from "./errors";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  tokenStore.clear();
});

afterEach(() => {
  setUnauthorizedHandler(null);
});

describe("api client", () => {
  it("calls the versioned API and returns the parsed body", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: "g1" }));

    const result = await api.get<{ id: string }>("/goals/g1");

    expect(result).toEqual({ id: "g1" });
    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:3000/api/v1/goals/g1");
  });

  it("sends the stored token as a bearer header, and JSON bodies with a content type", async () => {
    tokenStore.set("abc.def.ghi");
    fetchMock.mockResolvedValue(jsonResponse(201, {}));

    await api.post("/goals", { title: "Run a 10k" });

    const init = fetchMock.mock.calls[0][1]!;
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer abc.def.ghi");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(init.body).toBe('{"title":"Run a 10k"}');
  });

  it("omits the token when auth is false (login, register)", async () => {
    tokenStore.set("abc.def.ghi");
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await api.post("/auth/login", {}, { auth: false });

    expect(new Headers(fetchMock.mock.calls[0][1]!.headers).has("Authorization")).toBe(false);
  });

  it("turns the backend's error body into an ApiError with its code and field errors", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        statusCode: 400,
        code: "VALIDATION_FAILED",
        message: "Request validation failed",
        details: ["email must be an email"],
        requestId: "req-1",
      }),
    );

    const error = await api.post("/auth/register", {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: "VALIDATION_FAILED", requestId: "req-1" });
    expect((error as ApiError).fieldErrors).toEqual(["email must be an email"]);
  });

  it("falls back to a generic error when a proxy answers with HTML", async () => {
    fetchMock.mockResolvedValue(new Response("<html>Bad Gateway</html>", { status: 502 }));

    const error = await api.get("/goals").catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 502, code: "HTTP_502" });
  });

  it("calls the unauthorized handler on a 401", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(
      jsonResponse(401, { statusCode: 401, code: "UNAUTHORIZED", message: "Unauthorized" }),
    );

    await expect(api.get("/goals")).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("does not treat a failed login (401) as an expired session", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    fetchMock.mockResolvedValue(
      jsonResponse(401, { statusCode: 401, code: "UNAUTHORIZED", message: "Invalid credentials" }),
    );

    await expect(api.post("/auth/login", {}, { auth: false })).rejects.toThrow("Invalid credentials");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("reports a network failure as NETWORK_ERROR with a friendly message", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    const error = await api.get("/goals").catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
    expect(errorMessage(error)).toMatch(/can't reach replan/i);
  });

  it("gives up with TIMEOUT when the server is too slow", async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
        }),
    );

    const error = await api.get("/goals", { timeoutMs: 20 }).catch((e: unknown) => e);

    expect(error).toMatchObject({ code: "TIMEOUT" });
  });

  it("reports a caller cancellation as ABORTED, not as a timeout", async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
        }),
    );
    const controller = new AbortController();

    const pending = api.get("/goals", { signal: controller.signal }).catch((e: unknown) => e);
    controller.abort();

    expect(await pending).toMatchObject({ code: "ABORTED" });
  });
});
