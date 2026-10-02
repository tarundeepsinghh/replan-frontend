"use client";

import { useEffect, useRef, useState } from "react";

// How close to the bottom still counts as "at the bottom", in pixels.
const NEAR_BOTTOM_PX = 120;

function isNearBottom(): boolean {
  return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - NEAR_BOTTOM_PX;
}

// Chat scrolling that respects the reader. New messages and streaming text
// keep the page pinned to the bottom, but only while the reader is already
// there. Scroll up to re-read something and the page stays where you put it,
// with jumpToLatest() to come back.
//
// `contentKey` should change whenever the chat's content does (for example
// "message count : length of the last message"), so every streamed word can
// follow the bottom without re-running on unrelated renders.
export function useStickToBottom(contentKey: string) {
  const bottomRef = useRef<HTMLDivElement>(null);
  // A ref, not state: it's read on every streamed token and must not cause
  // a render of its own.
  const following = useRef(true);
  const [atBottom, setAtBottom] = useState(true);

  useEffect(() => {
    function onScroll() {
      following.current = isNearBottom();
      setAtBottom(following.current);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Content changes don't fire scroll events, so `following` still says
  // whether the reader was at the bottom before this content arrived.
  useEffect(() => {
    if (following.current) bottomRef.current?.scrollIntoView({ block: "end" });
  }, [contentKey]);

  function jumpToLatest() {
    following.current = true;
    bottomRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }

  return { bottomRef, atBottom, jumpToLatest };
}
