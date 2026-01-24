import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { playCrowdAudio, pauseCrowdAudio } from "@/lib/sounds";
import type { Match } from "@/types/cricket";

interface UseCrowdAudioSyncProps {
  match: Match | null;
  enabled?: boolean;
}

/**
 * Hook to synchronize crowd audio playback across all viewer devices
 * Subscribes to real-time updates from the matches table
 * and automatically plays/stops crowd audio when the flag changes
 */
export function useCrowdAudioSync({
  match,
  enabled = true,
}: UseCrowdAudioSyncProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  // Subscribe to crowd audio state changes
  useEffect(() => {
    if (!match || !enabled) return;

    // Handle initial state - sync with current match state
    if (match.crowd_audio_enabled && !isPlaying) {
      playCrowdAudio();
      setIsPlaying(true);
    } else if (!match.crowd_audio_enabled && isPlaying) {
      pauseCrowdAudio();
      setIsPlaying(false);
    }

    // Subscribe to real-time updates on the matches table
    const channel = supabase
      .channel(`match-${match.id}-audio`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "matches",
          filter: `id=eq.${match.id}`,
        },
        (payload: any) => {
          const updatedMatch = payload.new;

          // Check if crowd_audio_enabled changed
          if (updatedMatch.crowd_audio_enabled && !isPlaying) {
            playCrowdAudio();
            setIsPlaying(true);
          } else if (!updatedMatch.crowd_audio_enabled && isPlaying) {
            pauseCrowdAudio();
            setIsPlaying(false);
          }
        },
      )
      .subscribe();

    // Cleanup subscription on unmount or when match changes
    return () => {
      supabase.removeChannel(channel);
    };
  }, [match?.id, enabled]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (isPlaying) {
        pauseCrowdAudio();
      }
    };
  }, [isPlaying]);

  return { isPlaying };
}
