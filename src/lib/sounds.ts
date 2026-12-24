// Sound effects using Web Audio API for real-time celebration sounds
// Uses lazy initialization to comply with browser autoplay policies

import crowdCheeringAudio from '@/assets/crowd-cheering.mp3';

type SoundType = 'four' | 'six' | 'fifty' | 'century' | 'wicket';

let audioContext: AudioContext | null = null;
let crowdAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return audioContext;
}

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
  const ctx = getAudioContext();
  
  // Resume if suspended (required for user interaction policy)
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
  
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = type;
  gainNode.gain.setValueAtTime(volume, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
  
  oscillator.start(ctx.currentTime);
  oscillator.stop(ctx.currentTime + duration);
}

function playChord(frequencies: number[], duration: number, type: OscillatorType = 'sine', volume: number = 0.2) {
  frequencies.forEach(freq => playTone(freq, duration, type, volume));
}

export function playSound(type: SoundType) {
  try {
    const ctx = getAudioContext();
    
    // Resume audio context if suspended (required for user interaction policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    switch (type) {
      case 'four': {
        // Play crowd cheering audio for 5 seconds
        console.log('Playing four sound');
        const fourAudio = new Audio(crowdCheeringAudio);
        fourAudio.volume = 0.6;
        fourAudio.play().catch(err => console.warn('Four audio failed:', err));
        setTimeout(() => {
          fourAudio.pause();
          fourAudio.currentTime = 0;
        }, 5000);
        break;
      }

      case 'six': {
        // Play crowd cheering audio for 5 seconds
        console.log('Playing six sound');
        const sixAudio = new Audio(crowdCheeringAudio);
        sixAudio.volume = 0.7;
        sixAudio.play().catch(err => console.warn('Six audio failed:', err));
        setTimeout(() => {
          sixAudio.pause();
          sixAudio.currentTime = 0;
        }, 5000);
        break;
      }

      case 'fifty': {
        // Celebratory melody - achievement sound
        const fiftyNotes = [523, 659, 784, 1047];
        fiftyNotes.forEach((note, i) => {
          setTimeout(() => playTone(note, 0.2, 'sine', 0.3), i * 120);
        });
        setTimeout(() => playChord([784, 988, 1175], 0.6, 'sine', 0.25), 500);
        break;
      }

      case 'century': {
        // Grand celebration - epic achievement
        const centuryNotes = [392, 494, 587, 784, 988];
        centuryNotes.forEach((note, i) => {
          setTimeout(() => playTone(note, 0.25, 'sine', 0.3), i * 100);
        });
        setTimeout(() => {
          playChord([784, 988, 1175, 1568], 0.8, 'sine', 0.3);
        }, 600);
        setTimeout(() => {
          playChord([880, 1109, 1319, 1760], 1.0, 'sine', 0.25);
        }, 1000);
        break;
      }

      case 'wicket':
        // Dramatic descending sound - tension
        playTone(880, 0.3, 'sawtooth', 0.2);
        setTimeout(() => playTone(660, 0.3, 'sawtooth', 0.25), 150);
        setTimeout(() => playTone(440, 0.4, 'sawtooth', 0.3), 300);
        setTimeout(() => playChord([220, 277, 330], 0.6, 'triangle', 0.35), 500);
        break;
    }
  } catch (error) {
    console.warn('Audio playback failed:', error);
  }
}

export function resumeAudioContext() {
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
}

// Manual crowd audio controls for admin
export function playCrowdAudio() {
  if (crowdAudio) {
    crowdAudio.pause();
    crowdAudio.currentTime = 0;
  }
  crowdAudio = new Audio(crowdCheeringAudio);
  crowdAudio.volume = 0.7;
  crowdAudio.loop = true;
  crowdAudio.play().catch(console.warn);
}

export function pauseCrowdAudio() {
  if (crowdAudio) {
    crowdAudio.pause();
    crowdAudio.currentTime = 0;
    crowdAudio = null;
  }
}

export function isCrowdAudioPlaying(): boolean {
  return crowdAudio && !crowdAudio.paused;
}
