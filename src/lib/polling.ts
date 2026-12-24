/** Milliseconds between fallback refreshes of a match, or null to pause. */
export function pollDelay(liveConnected: boolean, tabHidden: boolean): number | null {
  if (tabHidden) return null;
  return liveConnected ? 15000 : 3000;
}
