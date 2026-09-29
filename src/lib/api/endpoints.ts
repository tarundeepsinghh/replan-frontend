import { api } from "./client";
import { streamRequest } from "./sse";
import type {
  AuthResult,
  FlagResult,
  Goal,
  GoalConversation,
  GoalStatus,
  Note,
  OnboardingEvent,
  OnboardingSession,
  Plan,
  PlanSummary,
  Task,
  TodayTask,
  User,
} from "./types";

// Calls that make the AI generate a plan. With a hosted model they take
// seconds; with a local CPU-only model, several minutes. The server enforces
// its own limits, so the client just waits long enough not to give up first.
const PLAN_TIMEOUT_MS = 10 * 60_000;
const AI_TIMEOUT_MS = 3 * 60_000;

export const authApi = {
  register: (body: { name: string; email: string; password: string; timezone: string }) =>
    api.post<AuthResult>("/auth/register", body, { auth: false }),
  login: (body: { email: string; password: string }) =>
    api.post<AuthResult>("/auth/login", body, { auth: false }),
};

export const usersApi = {
  me: (signal?: AbortSignal) => api.get<User>("/users/me", { signal }),
  update: (body: Partial<Pick<User, "name" | "timezone" | "emailOptOut">>) =>
    api.patch<User>("/users/me", body),
};

export const onboardingApi = {
  start: (goal: string, signal?: AbortSignal) =>
    streamJson<OnboardingEvent>("/onboarding", { goal }, signal),
  reply: (sessionId: string, message: string, signal?: AbortSignal) =>
    streamJson<OnboardingEvent>(`/onboarding/${sessionId}/messages`, { message }, signal),
  get: (sessionId: string) => api.get<OnboardingSession>(`/onboarding/${sessionId}`),
};

export const goalsApi = {
  list: (status?: Lowercase<GoalStatus>, signal?: AbortSignal) =>
    api.get<Goal[]>(`/goals${status ? `?status=${status}` : ""}`, { signal }),
  get: (id: string, signal?: AbortSignal) => api.get<Goal>(`/goals/${id}`, { signal }),
  conversation: (id: string, signal?: AbortSignal) =>
    api.get<GoalConversation>(`/goals/${id}/conversation`, { signal }),
  create: (sessionId: string) =>
    api.post<Goal>("/goals", { sessionId }, { timeoutMs: PLAN_TIMEOUT_MS }),
  rename: (id: string, title: string) => api.patch<Goal>(`/goals/${id}`, { title }),
  pause: (id: string, weeks: number) => api.post<Goal>(`/goals/${id}/pause`, { weeks }),
  resume: (id: string) => api.post<Goal>(`/goals/${id}/resume`),
  complete: (id: string) => api.post<Goal>(`/goals/${id}/complete`),
  abandon: (id: string) => api.post<Goal>(`/goals/${id}/abandon`),
  replan: (id: string, reason?: string) =>
    api.post<Plan>(`/goals/${id}/replan`, reason ? { reason } : {}, { timeoutMs: PLAN_TIMEOUT_MS }),
};

export const plansApi = {
  active: (goalId: string, signal?: AbortSignal) => api.get<Plan>(`/goals/${goalId}/plan`, { signal }),
  versions: (goalId: string, signal?: AbortSignal) =>
    api.get<PlanSummary[]>(`/goals/${goalId}/plans`, { signal }),
};

export const tasksApi = {
  today: (signal?: AbortSignal) => api.get<TodayTask[]>("/tasks/today", { signal }),
  week: (goalId: string, week: number, signal?: AbortSignal) =>
    api.get<Task[]>(`/goals/${goalId}/weeks/${week}/tasks`, { signal }),
  setStatus: (taskId: string, status: "completed" | "pending" | "skipped") =>
    api.patch<Task>(`/tasks/${taskId}`, { status }),
  flag: (taskId: string, reason: string) =>
    api.post<FlagResult>(`/tasks/${taskId}/flag`, { reason }, { timeoutMs: AI_TIMEOUT_MS }),
  replace: (taskId: string, suggestion: number) =>
    api.post<Task>(`/tasks/${taskId}/replace`, { suggestion }),
};

export const notesApi = {
  list: (goalId: string, signal?: AbortSignal) => api.get<Note[]>(`/goals/${goalId}/notes`, { signal }),
  add: (goalId: string, content: string) => api.post<Note>(`/goals/${goalId}/notes`, { content }),
};

// SSE stream whose events are JSON objects.
async function* streamJson<T>(path: string, body: unknown, signal?: AbortSignal): AsyncGenerator<T> {
  const events = await streamRequest(path, body, { signal, timeoutMs: AI_TIMEOUT_MS });
  for await (const event of events) yield JSON.parse(event.data) as T;
}
