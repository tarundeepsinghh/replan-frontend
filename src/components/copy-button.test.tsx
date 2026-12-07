import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatBubble } from "./chat-bubble";

describe("copying a coach reply", () => {
  afterEach(() => vi.restoreAllMocks());

  function mockClipboard() {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    return writeText;
  }

  it("copies the reply text and confirms it", async () => {
    const writeText = mockClipboard();
    render(
      <ol>
        <ChatBubble role="assistant" text="Start with two easy runs this week." />
      </ol>,
    );

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Copy response" })));

    expect(writeText).toHaveBeenCalledWith("Start with two easy runs this week.");
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("offers no copy button for your own messages or a reply still being typed", () => {
    render(
      <ol>
        <ChatBubble role="user" text="I can run 5 minutes" />
        <ChatBubble role="assistant" text="How many" typing />
      </ol>,
    );

    expect(screen.queryByRole("button", { name: "Copy response" })).toBeNull();
  });
});
