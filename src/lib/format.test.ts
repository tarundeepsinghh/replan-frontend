import { describe, expect, it } from "vitest";
import { daysBetween, taskProgress } from "./format";

describe("taskProgress", () => {
  it("counts done tasks out of every task in the plan, not only the ones already due", () => {
    // One task finished early, twelve still ahead: 1 of 13, not "100%".
    expect(taskProgress({ completed: 1, missed: 0, dueToday: 0, upcoming: 12 })).toEqual({
      done: 1,
      total: 13,
      ratio: 1 / 13,
    });
  });

  it("is zero, not NaN, before there is a plan", () => {
    expect(taskProgress({ completed: 0, missed: 0, dueToday: 0, upcoming: 0 }).ratio).toBe(0);
  });
});

describe("daysBetween", () => {
  it("counts calendar days, across month ends and in either direction", () => {
    expect(daysBetween("2026-11-28", "2026-11-29")).toBe(1);
    expect(daysBetween("2026-11-28", "2026-12-05")).toBe(7);
    expect(daysBetween("2026-11-29", "2026-11-28")).toBe(-1);
  });
});
