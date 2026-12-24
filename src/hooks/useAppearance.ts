import { useSyncExternalStore } from "react";
import { type Appearance, hexToHsl, parseAppearance, themeColors } from "@/lib/appearance";

const KEY = "neoscorer.appearance";
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set<() => void>();

const read = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // storage can be blocked in private windows
  }
};
let current = parseAppearance(read());

function apply() {
  const root = document.documentElement;
  const dark = current.mode === "dark" || (current.mode === "system" && systemDark.matches);
  const colors = themeColors(current.accent, dark);
  root.classList.toggle("dark", dark);
  root.dataset.backdrop = current.background;
  root.style.setProperty("--primary", hexToHsl(colors.primary));
  root.style.setProperty("--ring", hexToHsl(colors.primary));
  root.style.setProperty("--primary-foreground", hexToHsl(colors.primaryForeground));
  root.style.setProperty("--board", hexToHsl(colors.board));
}

export function setAppearance(change: Partial<Appearance>) {
  current = { ...current, ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // The choice still applies for this visit.
  }
  apply();
  listeners.forEach((l) => l());
}

/** Call once before the first render so the page does not flash the default colours. */
export function initAppearance() {
  apply();
  systemDark.addEventListener("change", apply);
}

export function useAppearance() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
