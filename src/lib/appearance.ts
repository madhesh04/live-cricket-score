export type Mode = "light" | "dark" | "system";
export type Background = "plain" | "glow" | "balls";
export interface Appearance {
  mode: Mode;
  accent: string;
  background: Background;
}

export const DEFAULT_APPEARANCE: Appearance = { mode: "light", accent: "#4f46e5", background: "plain" };
export const MODES: { value: Mode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match device" },
];
export const BACKGROUNDS: { value: Background; label: string }[] = [
  { value: "plain", label: "Plain" },
  { value: "glow", label: "Soft glow" },
  { value: "balls", label: "3D cricket balls" },
];
export const ACCENTS = [
  { name: "Blue", value: "#4f46e5" },
  { name: "Sky", value: "#0369a1" },
  { name: "Green", value: "#15803d" },
  { name: "Orange", value: "#c2410c" },
  { name: "Red", value: "#be123c" },
  { name: "Purple", value: "#7e22ce" },
];

const HEX = /^#[0-9a-f]{6}$/i;

export function parseAppearance(stored: string | null): Appearance {
  let raw: Partial<Appearance> = {};
  try {
    raw = JSON.parse(stored ?? "{}") ?? {};
  } catch {
    // A damaged value is treated as no choice.
  }
  return {
    mode: MODES.some((m) => m.value === raw.mode) ? raw.mode! : DEFAULT_APPEARANCE.mode,
    accent: typeof raw.accent === "string" && HEX.test(raw.accent) ? raw.accent : DEFAULT_APPEARANCE.accent,
    background: BACKGROUNDS.some((b) => b.value === raw.background) ? raw.background! : DEFAULT_APPEARANCE.background,
  };
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: number[]) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const mix = (a: string, b: string, t: number) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));

function luminance(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two colours. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Moves a colour towards black or white until it can be read against the other. */
function readable(colour: string, against: string, towards: string) {
  let t = 0;
  let result = colour;
  while (contrast(result, against) < 4.6 && t < 1) {
    t += 0.04;
    result = mix(colour, towards, Math.min(t, 1));
  }
  return result;
}

export function themeColors(accent: string, dark: boolean) {
  const primary = dark ? readable(accent, "#121317", "#ffffff") : readable(accent, "#f5f5f5", "#000000");
  return {
    primary,
    primaryForeground: contrast("#ffffff", primary) >= 4.5 ? "#ffffff" : "#121317",
    board: readable(accent, "#ffffff", "#000000"),
  };
}

/** "#rrggbb" to the "H S% L%" form the CSS tokens use. */
export function hexToHsl(hex: string) {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return `${(h * 60).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}
