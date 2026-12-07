"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowDownIcon, ArrowUpIcon, Loader2Icon, RotateCwIcon, SparklesIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CharCount } from "@/components/char-count";
import { ChatBubble } from "@/components/chat-bubble";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { goalsApi, onboardingApi } from "@/lib/api/endpoints";
import { ApiError, errorMessage, isRetriableAiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/query-keys";
import { TEXT_LIMITS } from "@/lib/limits";
import { useStickToBottom } from "@/lib/hooks/use-stick-to-bottom";
import { reportUsageLimit } from "@/lib/usage-limit";
import type { NotAchievableDetails, OnboardingEvent } from "@/lib/api/types";

type Message = { role: "user" | "assistant"; text: string };
type Ready = Extract<OnboardingEvent, { type: "ready" }>;
type Phase = "describe" | "chatting" | "ready" | "creating" | "refused";

const EXAMPLES = ["Run a 5k without stopping", "Learn conversational Spanish", "Read 12 books this year"];

// The conversation in progress survives a reload or a closed tab: its ID is
// remembered here and the conversation itself is fetched back from the
// server (which keeps it for an hour).
const SESSION_KEY = "replan_onboarding_session";
const savedSession = {
  get: () => {
    try {
      return window.localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  },
  set: (id: string) => {
    try {
      window.localStorage.setItem(SESSION_KEY, id);
    } catch {
      /* storage unavailable: the conversation just won't survive a reload */
    }
  },
  clear: () => {
    try {
      window.localStorage.removeItem(SESSION_KEY);
    } catch {
      /* nothing to clear */
    }
  },
};

export default function NewGoalPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<Phase>("describe");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  // The answer box is disabled while the coach writes, which drops focus.
  // Give it back the moment the question is complete, so the user can type.
  const answerRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!streaming) answerRef.current?.focus();
  }, [streaming]);
  const [question, setQuestion] = useState<{ n: number; max: number } | null>(null);
  const [ready, setReady] = useState<Ready | null>(null);
  const [refusal, setRefusal] = useState<NotAchievableDetails | null>(null);
  const [error, setError] = useState<{ message: string; retry: () => void } | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [secondDraft, setSecondDraft] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Leaving the page closes the stream, which tells the server to stop the AI.
  useEffect(() => () => abortRef.current?.abort(), []);
  // Follow the conversation as it streams, unless you've scrolled up to read.
  const { bottomRef, atBottom, jumpToLatest } = useStickToBottom(
    `${messages.length}:${messages.at(-1)?.text.length ?? 0}:${phase}`,
  );

  // Pick up where you left off.
  useEffect(() => {
    const id = savedSession.get();
    // Every state update happens in the async callback, never synchronously
    // in the effect, which would cost an extra render.
    Promise.resolve(id ? onboardingApi.get(id) : null)
      .then((session) => {
        if (!session) return;
        setSessionId(session.sessionId);
        setMessages([
          { role: "user", text: session.goal },
          ...session.messages.map((m) => ({ role: m.role, text: m.content })),
        ]);
        if (session.status === "ready" && session.result) {
          setReady({ type: "ready", ...session.result });
          setPhase("ready");
        } else {
          setQuestion(session.questionsAsked ? { n: session.questionsAsked, max: session.maxQuestions } : null);
          setPhase("chatting");
        }
      })
      // Expired (after an hour) or finished elsewhere: start fresh.
      .catch(() => savedSession.clear())
      .finally(() => setRestoring(false));
  }, []);

  const appendToAssistant = (text: string) =>
    setMessages((m) => {
      const last = m.at(-1);
      return last?.role === "assistant"
        ? [...m.slice(0, -1), { ...last, text: last.text + text }]
        : [...m, { role: "assistant", text }];
    });
  const dropEmptyAssistant = () =>
    setMessages((m) => (m.at(-1)?.role === "assistant" && !m.at(-1)?.text ? m.slice(0, -1) : m));

  // One turn of the conversation: send, then read the streamed reply.
  async function turn(kind: "start" | "reply", text: string, currentSession: string | null) {
    setError(null);
    setStreaming(true);
    setMessages((m) => [...m, { role: "assistant", text: "" }]);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const events =
        kind === "start"
          ? onboardingApi.start(text, controller.signal)
          : onboardingApi.reply(currentSession!, text, controller.signal);
      for await (const event of events) {
        if (event.type === "session") {
          setSessionId(event.sessionId);
          savedSession.set(event.sessionId);
        } else if (event.type === "token") appendToAssistant(event.text);
        else if (event.type === "question") setQuestion({ n: event.questionNumber, max: event.maxQuestions });
        else if (event.type === "ready") {
          dropEmptyAssistant();
          setReady(event);
          setPhase("ready");
        } else if (event.type === "error") {
          throw new ApiError({ statusCode: 0, code: event.code, message: event.message });
        }
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      dropEmptyAssistant();
      reportUsageLimit(err);
      setError({ message: errorMessage(err), retry: () => void turn(kind, text, currentSession) });
    } finally {
      setStreaming(false);
    }
  }

  function start(goal: string) {
    setMessages([{ role: "user", text: goal }]);
    setSessionId(null);
    setQuestion(null);
    setReady(null);
    setRefusal(null);
    setPhase("chatting");
    void turn("start", goal, null);
  }

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || streaming) return;
    setDraft("");
    if (phase === "describe") return start(text);
    setMessages((m) => [...m, { role: "user", text }]);
    void turn("reply", text, sessionId);
  }

  // Enter sends; Shift+Enter makes a new line.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  function startOver() {
    savedSession.clear();
    setMessages([]);
    setSessionId(null);
    setError(null);
    setPhase("describe");
  }

  async function createGoal(attempt = 1): Promise<void> {
    if (!sessionId) return;
    setPhase("creating");
    setSecondDraft(attempt > 1);
    setError(null);
    try {
      const goal = await goalsApi.create(sessionId);
      savedSession.clear();
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await queryClient.invalidateQueries({ queryKey: queryKeys.today });
      router.push(`/goals/${goal.id}`);
    } catch (err) {
      reportUsageLimit(err);
      if (err instanceof ApiError && err.code === "GOAL_NOT_ACHIEVABLE") {
        setRefusal(err.details as NotAchievableDetails);
        setPhase("refused");
      } else if (attempt === 1 && isRetriableAiError(err)) {
        // AI output varies call to call: a draft that failed our checks
        // usually passes the second time. One automatic retry, no more.
        return createGoal(2);
      } else {
        // The conversation is kept server-side, so trying again is cheap.
        setPhase("ready");
        setError({ message: errorMessage(err), retry: () => void createGoal(1) });
      }
    }
  }

  if (restoring) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-3 px-4 py-16" aria-busy>
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (phase === "describe") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-16">
        <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">New goal</p>
        <h1 className="mt-3 text-4xl font-semibold text-balance sm:text-5xl">
          Where do you want to <em className="text-primary">get to</em>?
        </h1>
        <p className="mt-2 text-muted-foreground">
          Say it in your own words: one line, or a few paragraphs about your schedule, constraints and what has tripped
          you up before. The more you tell it, the fewer questions and the better the plan.
        </p>
        <form onSubmit={send} className="mt-6 space-y-3">
          <Textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="I want to run a 10k by March"
            className="max-h-[55vh] min-h-28 overflow-y-auto text-base"
            maxLength={TEXT_LIMITS.goal}
          />
          <CharCount value={draft} max={TEXT_LIMITS.goal} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.map((example) => (
                <Button key={example} type="button" variant="outline" size="sm" onClick={() => start(example)}>
                  {example}
                </Button>
              ))}
            </div>
            <Button type="submit" disabled={draft.trim().length < 3}>
              Continue
            </Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-8">
      <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>Setting up your goal</span>
        {question && phase === "chatting" && (
          <span>
            Question {question.n} of up to {question.max}
          </span>
        )}
      </div>

      <ol className="flex-1 space-y-3" aria-live="polite">
        {messages.map((message, i) => (
          <ChatBubble
            key={i}
            role={message.role}
            text={message.text}
            typing={streaming && i === messages.length - 1 && message.role === "assistant"}
          />
        ))}
      </ol>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-destructive/40 p-3 text-sm"
        >
          <span>{error.message}</span>
          <Button size="sm" variant="outline" onClick={error.retry}>
            <RotateCwIcon /> Try again
          </Button>
        </div>
      )}

      {phase === "chatting" && (
        <form onSubmit={send} className="mt-6 flex items-end gap-2">
          <Textarea
            ref={answerRef}
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={streaming ? "Thinking…" : "Your answer"}
            disabled={streaming || !sessionId}
            className="max-h-[40vh] min-h-12 overflow-y-auto"
            maxLength={TEXT_LIMITS.answer}
          />
          <Button type="submit" size="icon" disabled={streaming || !draft.trim()} aria-label="Send">
            {streaming ? <Loader2Icon className="animate-spin" /> : <ArrowUpIcon />}
          </Button>
        </form>
      )}
      {phase === "chatting" && <CharCount value={draft} max={TEXT_LIMITS.answer} className="mt-1 mr-12" />}

      {phase === "ready" && ready && (
        <Card className="mt-6 border-primary/40">
          <CardHeader>
            <CardTitle>{ready.title}</CardTitle>
            <CardDescription>About {ready.targetWeeks} weeks</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{ready.summary}</p>
          </CardContent>
          <CardFooter className="gap-2">
            <Button onClick={() => void createGoal(1)}>
              <SparklesIcon /> Build my plan
            </Button>
            <Button variant="ghost" onClick={startOver}>
              Start over
            </Button>
          </CardFooter>
        </Card>
      )}

      {phase === "creating" && (
        <Card className="mt-6">
          <CardContent className="flex items-center gap-4 py-8">
            <Loader2Icon className="size-6 shrink-0 animate-spin text-primary" aria-hidden />
            <div>
              <p className="font-display text-lg">
                {secondDraft ? "Drafting another version…" : "Building your plan…"}
              </p>
              <p className="text-sm text-muted-foreground">
                {secondDraft
                  ? "The first draft didn't pass our quality checks, so nothing was saved. Trying once more."
                  : "Weekly milestones and your first two weeks of tasks. This usually takes 10 to 30 seconds."}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {phase === "refused" && refusal && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Let&apos;s make this achievable</CardTitle>
            <CardDescription>{refusal.reason}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm font-medium">Some realistic alternatives:</p>
            <div className="flex flex-wrap gap-2">
              {refusal.alternatives.map((alternative) => (
                <Button key={alternative} variant="outline" size="sm" onClick={() => start(alternative)}>
                  {alternative}
                </Button>
              ))}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="ghost" onClick={startOver}>
              Try a different goal
            </Button>
          </CardFooter>
        </Card>
      )}
      <div ref={bottomRef} />

      {!atBottom && messages.length > 0 && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={jumpToLatest}
          className="fixed bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full shadow-md"
        >
          <ArrowDownIcon /> {streaming ? "Coach is typing" : "Latest"}
        </Button>
      )}
    </div>
  );
}
