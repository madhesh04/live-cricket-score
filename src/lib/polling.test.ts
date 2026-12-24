import { describe, expect, it } from "vitest";
import { pollDelay } from "./polling";

describe("pollDelay", () => {
  it("polls slowly while live updates are connected", () => {
    expect(pollDelay(true, false)).toBe(15000);
  });
  it("polls quickly when live updates are down", () => {
    expect(pollDelay(false, false)).toBe(3000);
  });
  it("does not poll a hidden tab", () => {
    expect(pollDelay(true, true)).toBeNull();
    expect(pollDelay(false, true)).toBeNull();
  });
});
