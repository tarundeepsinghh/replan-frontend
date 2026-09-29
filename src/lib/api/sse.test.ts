import { describe, expect, it, vi } from "vitest";
import { readSseEvents, type SseEvent, streamRequest } from "./sse";

// A byte stream that delivers the given strings as separate network chunks.
function streamOf(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>): Promise<SseEvent[]> {
  const events: SseEvent[] = [];
  for await (const event of readSseEvents(stream)) events.push(event);
  return events;
}

describe("readSseEvents", () => {
  it("parses events separated by blank lines", async () => {
    const events = await collect(
      streamOf(['data: {"type":"token","content":"Hi"}\n\ndata: {"type":"done"}\n\n']),
    );

    expect(events.map((e) => JSON.parse(e.data))).toEqual([
      { type: "token", content: "Hi" },
      { type: "done" },
    ]);
  });

  it("reassembles an event split across network chunks", async () => {
    const events = await collect(streamOf(['da', 'ta: {"type":"tok', 'en"}\n', "\n"]));

    expect(events).toEqual([{ event: "message", data: '{"type":"token"}', id: undefined }]);
  });

  it("handles several events arriving in one chunk", async () => {
    const events = await collect(streamOf(["data: a\n\ndata: b\n\ndata: c\n\n"]));

    expect(events.map((e) => e.data)).toEqual(["a", "b", "c"]);
  });

  it("accepts \\r\\n line endings", async () => {
    const events = await collect(streamOf(["event: done\r\ndata: x\r\n\r\n"]));

    expect(events).toEqual([{ event: "done", data: "x", id: undefined }]);
  });

  it("joins multiple data lines with a newline", async () => {
    const events = await collect(streamOf(["data: line one\ndata: line two\n\n"]));

    expect(events[0].data).toBe("line one\nline two");
  });

  it("ignores comment lines (keep-alives) and comment-only blocks", async () => {
    const events = await collect(streamOf([": keep-alive\n\n: ping\ndata: real\n\n"]));

    expect(events.map((e) => e.data)).toEqual(["real"]);
  });

  it("drops an event left unfinished when the stream ends", async () => {
    const events = await collect(streamOf(["data: complete\n\ndata: cut off mid-"]));

    expect(events.map((e) => e.data)).toEqual(["complete"]);
  });

  it("cancels the underlying stream when the consumer stops early", async () => {
    const cancel = vi.fn();
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(encoder.encode("data: more\n\n"));
      },
      cancel,
    });

    // Read one event, then stop, as a `break` out of for-await does.
    const events = readSseEvents(stream);
    await events.next();
    await events.return(undefined);

    expect(cancel).toHaveBeenCalled();
  });
});

describe("streamRequest", () => {
  it("keeps reading after the timeout once the stream has started", async () => {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode("data: first\n\n"));
        // A pause longer than the 20ms timeout, like a model thinking.
        await new Promise((resolve) => setTimeout(resolve, 60));
        controller.enqueue(encoder.encode("data: second\n\n"));
        controller.close();
      },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init: RequestInit) => {
        // Behave like a real fetch: aborting the signal errors the body.
        init.signal?.addEventListener("abort", () => body.cancel(init.signal?.reason));
        return Promise.resolve(new Response(body, { status: 200 }));
      }),
    );

    const events = await collect(await streamRequest("/onboarding", {}, { timeoutMs: 20 }).then(toStream));

    expect(events.map((e) => e.data)).toEqual(["first", "second"]);
  });
});

// Adapts the generator from streamRequest to what collect() expects.
function toStream(events: AsyncGenerator<SseEvent>): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      for await (const e of events) controller.enqueue(encoder.encode(`data: ${e.data}\n\n`));
      controller.close();
    },
  });
}
