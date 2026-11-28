import { describe, expect, it } from "vitest";
import { isSafeAppPath } from "./safe-path";

describe("isSafeAppPath", () => {
  it("allows paths inside the app", () => {
    expect(isSafeAppPath("/goals")).toBe(true);
    expect(isSafeAppPath("/goals/0193-abc/checkin?week=2")).toBe(true);
  });

  it("rejects anything that leaves the site or runs code", () => {
    for (const path of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
      "goals",
      "",
      null,
      undefined,
    ]) {
      expect(isSafeAppPath(path)).toBe(false);
    }
  });
});
