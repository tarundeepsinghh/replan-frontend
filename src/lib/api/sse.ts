import { sendRequest, type RequestOptions } from "./client";

// One Server-Sent Event. `data` is the raw text; callers parse it (the
// onboarding stream sends JSON).
export interface SseEvent {
  event: string;
  data: string;
  id?: string;
}

// Parses an SSE byte stream into events, following the SSE spec: events are
// separated by a blank line, each line is "field: value", several data lines
// join with "\n", lines starting with ":" are comments (used as keep-alives),
// and an event left unfinished when the stream ends is dropped.
//
// Network chunks don't line up with events: one chunk can hold half an event
// or three of them, so text is buffered until a full event has arrived.
export async function* readSseEvents(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<SseEvent> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;

      // SSE allows \r\n, \r and \n line endings; normalise to \n.
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n?/g, "\n");

      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const event = parseBlock(block);
        if (event) yield event;
      }
    }
  } finally {
    // Runs when the stream ends and also when the consumer stops early
    // (break, or an unmounted component). Cancelling the reader closes the
    // connection, which tells the server to stop generating (and stop paying
    // for) tokens nobody will read.
    await reader.cancel().catch(() => undefined);
  }
}

function parseBlock(block: string): SseEvent | null {
  let event = "message";
  let id: string | undefined;
  const data: string[] = [];

  for (const line of block.split("\n")) {
    if (line === "" || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    // One optional space after the colon is part of the syntax, not the value.
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);

    if (field === "data") data.push(value);
    else if (field === "event") event = value;
    else if (field === "id") id = value;
  }

  // A block with no data (only comments, say) dispatches nothing.
  if (data.length === 0) return null;
  return { event, data: data.join("\n"), id };
}

// POSTs a JSON body and returns the response's events as they arrive. The
// browser's EventSource can't do this: it only makes GET requests and can't
// send an Authorization header.
//
// If the server rejects the request before streaming starts (bad input, rate
// limited, ...), it answers with a normal JSON error and this throws an
// ApiError, the same as any other API call.
export async function streamRequest(
  path: string,
  body: unknown,
  options: Omit<RequestOptions, "body"> = {},
): Promise<AsyncGenerator<SseEvent>> {
  const { response, clearTimeout } = await sendRequest(
    "POST",
    path,
    { timeoutMs: 30_000, ...options, body },
    "text/event-stream",
  );
  // The timeout covers the time until the stream opens, not the whole
  // stream: a long AI answer is fine as long as it starts promptly. (The
  // server sends heartbeats and has its own limits.)
  clearTimeout();
  if (!response.body) throw new Error("Streaming response has no body");
  return readSseEvents(response.body);
}
