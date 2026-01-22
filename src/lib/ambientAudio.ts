// Ambient audio manager for break mode
// Uses ElevenLabs Music API for high-quality background music

let audioElement: HTMLAudioElement | null = null;
let isPlaying = false;
let isMuted = false;

const MUSIC_PROMPT = "Calm ambient relaxing cinematic background music, soft piano and gentle strings, peaceful and professional, perfect for a sports broadcast intermission break";

export async function startAmbientAudio(): Promise<boolean> {
  if (isPlaying && audioElement) {
    return true;
  }

  try {
    console.log("Fetching ambient music from ElevenLabs...");
    
    const response = await fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/elevenlabs-music`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ 
          prompt: MUSIC_PROMPT,
          duration: 60 // 60 seconds of music
        }),
      }
    );

    if (!response.ok) {
      console.error("Failed to fetch music:", response.status);
      return false;
    }

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    
    // Create and configure audio element
    audioElement = new Audio(audioUrl);
    audioElement.loop = true;
    audioElement.volume = isMuted ? 0 : 0.4;
    
    // Handle cleanup when audio ends
    audioElement.onended = () => {
      if (audioElement && isPlaying) {
        audioElement.currentTime = 0;
        audioElement.play().catch(console.warn);
      }
    };

    await audioElement.play();
    isPlaying = true;
    console.log("Ambient music started successfully");
    return true;
  } catch (error) {
    console.warn("Failed to start ambient audio:", error);
    return false;
  }
}

export function stopAmbientAudio(): void {
  if (!audioElement) return;

  try {
    // Fade out
    const fadeInterval = setInterval(() => {
      if (audioElement && audioElement.volume > 0.05) {
        audioElement.volume = Math.max(0, audioElement.volume - 0.05);
      } else {
        clearInterval(fadeInterval);
        if (audioElement) {
          audioElement.pause();
          audioElement.src = '';
          audioElement = null;
        }
        isPlaying = false;
      }
    }, 50);
  } catch (e) {
    // Force stop
    if (audioElement) {
      audioElement.pause();
      audioElement.src = '';
      audioElement = null;
    }
    isPlaying = false;
  }
}

export function setAmbientVolume(volume: number): void {
  if (audioElement) {
    audioElement.volume = Math.max(0, Math.min(1, volume));
  }
}

export function muteAmbientAudio(muted: boolean): void {
  isMuted = muted;
  if (audioElement) {
    audioElement.volume = muted ? 0 : 0.4;
  }
}

export function isAmbientPlaying(): boolean {
  return isPlaying;
}
