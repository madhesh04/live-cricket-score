import { describe, expect, it } from "vitest";
import { ACCENTS, contrast, DEFAULT_APPEARANCE, parseAppearance, themeColors } from "./appearance";

describe("parseAppearance", () => {
  it("falls back to the default for missing or broken storage", () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("{nonsense")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("null")).toEqual(DEFAULT_APPEARANCE);
  });
  it("keeps valid choices and drops invalid ones", () => {
    expect(parseAppearance('{"mode":"dark","accent":"#ff0000","background":"nope"}')).toEqual({
      mode: "dark", accent: "#ff0000", background: DEFAULT_APPEARANCE.background,
    });
    expect(parseAppearance('{"accent":"red; }"}').accent).toBe(DEFAULT_APPEARANCE.accent);
  });
});

describe("themeColors", () => {
  const accents = [...ACCENTS.map((a) => a.value), "#ffff00", "#ffffff", "#000000", "#7fffd4"];
  for (const dark of [false, true]) {
    it(`keeps any accent readable in ${dark ? "dark" : "light"} mode`, () => {
      for (const accent of accents) {
        const c = themeColors(accent, dark);
        const page = dark ? "#121317" : "#f5f5f5";
        expect(contrast(c.primary, page), `${accent} as text`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.primaryForeground, c.primary), `${accent} button`).toBeGreaterThanOrEqual(4.5);
        expect(contrast("#ffffff", c.board), `${accent} scoreboard`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
