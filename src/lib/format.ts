// Small display helpers shared by the pages.

export function percent(rate: number | null): string {
  return rate === null ? "–" : `${Math.round(rate * 100)}%`;
}

// Tasks done out of every task in the plan so far. The API's completionRate
// only counts tasks that were already due, so finishing the first task early
// showed "100%" with twelve still to go; this is what "done so far" means to
// a person.
export function taskProgress(p: { completed: number; missed: number; dueToday: number; upcoming: number }) {
  const total = p.completed + p.missed + p.dueToday + p.upcoming;
  return { done: p.completed, total, ratio: total === 0 ? 0 : p.completed / total };
}

// Whole days from `from` to `to` ('YYYY-MM-DD' calendar dates).
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function minutes(total: number): string {
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

// "Mon 14 Sep" for a 'YYYY-MM-DD' calendar date. Formatted in UTC because the
// string is already the user's local date; converting it would shift it.
export function shortDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// "3 days ago", "in 2 weeks"
export function relativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

export const GOAL_STATUS_LABEL = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ABANDONED: "Stopped",
} as const;

// Today's date ('YYYY-MM-DD') in a timezone: the same rule the server uses,
// so "is this task in the future?" agrees on both sides.
export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(),
  );
}
