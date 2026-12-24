import { useEffect } from "react";
import { playCrowdAudio, pauseCrowdAudio } from "@/lib/sounds";
import type { Match } from "@/types/cricket";

interface UseCrowdAudioSyncProps {
  match: Match | null;
  enabled?: boolean;
}

/**
 * Plays crowd audio while the match says it should be on. useMatch keeps the
 * match current on every device, so no separate subscription is needed.
 */
export function useCrowdAudioSync({ match, enabled = true }: UseCrowdAudioSyncProps) {
  const isPlaying = enabled && !!match?.crowd_audio_enabled;

  useEffect(() => {
    if (!isPlaying) return;
    playCrowdAudio();
    return () => pauseCrowdAudio();
  }, [isPlaying]);

  return { isPlaying };
}
