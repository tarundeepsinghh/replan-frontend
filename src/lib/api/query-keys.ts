// Every TanStack Query cache key in one place, so a mutation can invalidate
// exactly the data it changed (e.g. completing a task refreshes today's list
// and that goal's progress, nothing else).
export const queryKeys = {
  me: ["me"] as const,
  goals: ["goals"] as const,
  goal: (id: string) => ["goals", id] as const,
  plan: (goalId: string) => ["goals", goalId, "plan"] as const,
  planVersions: (goalId: string) => ["goals", goalId, "plans"] as const,
  week: (goalId: string, week: number) => ["goals", goalId, "weeks", week] as const,
  notes: (goalId: string) => ["goals", goalId, "notes"] as const,
  conversation: (goalId: string) => ["goals", goalId, "conversation"] as const,
  today: ["tasks", "today"] as const,
  checkinCurrent: (goalId: string) => ["goals", goalId, "checkins", "current"] as const,
  checkins: (goalId: string) => ["goals", goalId, "checkins"] as const,
  inbox: ["notifications"] as const,
  usage: ["usage"] as const,
};
