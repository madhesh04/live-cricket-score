import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useAppearance } from "@/hooks/useAppearance";

export function Backdrop() {
  const { background } = useAppearance();
  const { pathname } = useLocation();
  const canvas = useRef<HTMLCanvasElement>(null);
  // Never behind the scoring screens: the scorer's phone has to last the match.
  const show = background === "balls" && !pathname.startsWith("/admin");

  useEffect(() => {
    if (!show || !canvas.current) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const target = canvas.current;
    // three.js is downloaded only by people who choose this background.
    import("./BallsScene")
      .then(({ startBalls }) => {
        if (!cancelled) stop = startBalls(target);
      })
      .catch((error) => console.warn("3D background unavailable:", error));
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [show]);

  if (!show) return null;
  return <canvas ref={canvas} data-testid="backdrop" aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-60" />;
}
