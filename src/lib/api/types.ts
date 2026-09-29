// Response shapes of the Replan API, mirroring the backend's presenters
// (src/**/*.presenter.ts in the backend repo). Dates are ISO strings;
// calendar days are 'YYYY-MM-DD'.

export type IsoDate = string;

export interface User {
  id: string;
  email: string;
  name: string;
  timezone: string;
  emailOptOut: boolean;
  createdAt: string;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export type GoalStatus = "ACTIVE" | "PAUSED" | "COMPLETED" | "ABANDONED";

export interface GoalProgress {
  completed: number;
  missed: number;
  dueToday: number;
  upcoming: number;
  // completed / (completed + missed); null until something has been due.
  completionRate: number | null;
}

export interface Milestone {
  week: number;
  theme: string;
  milestone: string;
}

export interface Goal {
  id: string;
  title: string;
  goal: string;
  summary: string;
  status: GoalStatus;
  startDate: IsoDate;
  targetWeeks: number;
  currentWeek: number;
  pausedUntil: IsoDate | null;
  lastActivityAt: string;
  createdAt: string;
  progress: GoalProgress;
  plan: { id: string; version: number; currentMilestone: Milestone | null } | null;
}

export type PlanSource = "INITIAL" | "WEEKLY_REPLAN" | "REENGAGEMENT" | "MANUAL";

export interface PlanSummary {
  id: string;
  version: number;
  status: "ACTIVE" | "SUPERSEDED";
  source: PlanSource;
  reason: string | null;
  startsOn: IsoDate;
  createdAt: string;
}

export interface Plan extends PlanSummary {
  title: string;
  summary: string;
  totalWeeks: number;
  currentWeek: number;
  weeks: (Milestone & { isCurrent: boolean; isPast: boolean })[];
}

export type TaskStatus = "PENDING" | "COMPLETED" | "SKIPPED" | "REPLACED" | "SUPERSEDED";

export interface Task {
  id: string;
  goalId: string;
  planId: string;
  date: IsoDate;
  weekNum: number;
  position: number;
  title: string;
  whyItMatters: string;
  estimatedMinutes: number;
  status: TaskStatus;
  completedAt: string | null;
  flagReason: string | null;
  replacesTaskId: string | null;
}

export interface TodayTask extends Task {
  goal: { id: string; title: string };
}

export interface Suggestion {
  index: number;
  title: string;
  whyItMatters: string;
  estimatedMinutes: number;
}

export interface FlagResult {
  taskId: string;
  expiresInSeconds: number;
  suggestions: Suggestion[];
}

export interface Note {
  id: string;
  goalId: string;
  content: string;
  createdAt: string;
}

// ─── Onboarding (Server-Sent Events) ─────────────────────────────────────────

export type OnboardingEvent =
  | { type: "session"; sessionId: string }
  | { type: "token"; text: string }
  | { type: "question"; questionNumber: number; maxQuestions: number }
  | { type: "ready"; title: string; summary: string; targetWeeks: number }
  | { type: "error"; code: string; message: string };

export interface OnboardingSession {
  sessionId: string;
  goal: string;
  messages: { role: "user" | "assistant"; content: string }[];
  questionsAsked: number;
  maxQuestions: number;
  status: "asking" | "ready";
  result: { title: string; summary: string; targetWeeks: number } | null;
}

export interface ChatMessage {
  // "divider" marks the start of a later conversation about the goal.
  role: "user" | "assistant" | "divider";
  content: string;
  at?: string;
}

// The onboarding conversation that created a goal.
export interface GoalConversation {
  goalId: string;
  startedAt: string;
  messages: ChatMessage[];
}

// ─── Check-ins ───────────────────────────────────────────────────────────────

export interface Checkin {
  id: string;
  week: number;
  weekStart: IsoDate;
  rating: number;
  journal: string | null;
  completionRate: number;
  feedback: string | null;
  createdAt: string;
}

export interface WeekStatus {
  week: number;
  weekStart: IsoDate;
  weekEnd: IsoDate;
  completed: number;
  due: number;
  remaining: number;
  checkin: Checkin | null;
}

// ─── Notifications ───────────────────────────────────────────────────────────

export type NotificationKind =
  | "PLAN_READY"
  | "PLAN_UPDATED"
  | "DAILY_REMINDER"
  | "TIP"
  | "CHECKIN_FEEDBACK"
  | "GOAL_PAUSED"
  | "CHECKIN_PROMPT"
  | "REENGAGEMENT_NUDGE"
  | "REENGAGEMENT_HONEST"
  | "REENGAGEMENT_DECISION";

export interface AppNotification {
  id: string;
  goalId: string | null;
  kind: NotificationKind;
  title: string;
  body: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface Inbox {
  items: AppNotification[];
  unreadCount: number;
}

export interface Usage {
  ai: { used: number; limit: number; remaining: number; resetsAt: string };
}

export interface EmailActionPreview {
  action: "replan" | "pause" | "archive";
  goalId: string;
  goalTitle: string;
  goalStatus: GoalStatus;
}

// details of a 422 GOAL_NOT_ACHIEVABLE
export interface NotAchievableDetails {
  reason: string;
  alternatives: string[];
}
