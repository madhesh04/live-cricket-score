// Sound effects using Web Audio API for real-time celebration sounds

type SoundType = 'four' | 'six' | 'fifty' | 'century' | 'wicket';

const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

function playTone(frequency: number, duration: number, type: OscillatorType = 'sine', volume: number = 0.3) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = type;
  gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
}

function playChord(frequencies: number[], duration: number, type: OscillatorType = 'sine', volume: number = 0.2) {
  frequencies.forEach(freq => playTone(freq, duration, type, volume));
}

export function playSound(type: SoundType) {
  // Resume audio context if suspended (required for user interaction policy)
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }

  switch (type) {
    case 'four':
      // Quick double beep - energetic
      playTone(880, 0.15, 'square', 0.25);
      setTimeout(() => playTone(1100, 0.2, 'square', 0.3), 150);
      break;

    case 'six':
      // Triumphant ascending fanfare
      playChord([523, 659, 784], 0.3, 'sine', 0.2);
      setTimeout(() => playChord([587, 740, 880], 0.3, 'sine', 0.25), 200);
      setTimeout(() => playChord([659, 831, 1047], 0.5, 'sine', 0.3), 400);
      break;

    case 'fifty':
      // Celebratory melody - achievement sound
      const fiftyNotes = [523, 659, 784, 1047];
      fiftyNotes.forEach((note, i) => {
        setTimeout(() => playTone(note, 0.2, 'sine', 0.3), i * 120);
      });
      setTimeout(() => playChord([784, 988, 1175], 0.6, 'sine', 0.25), 500);
      break;

    case 'century':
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

    case 'wicket':
      // Dramatic descending sound - tension
      playTone(880, 0.3, 'sawtooth', 0.2);
      setTimeout(() => playTone(660, 0.3, 'sawtooth', 0.25), 150);
      setTimeout(() => playTone(440, 0.4, 'sawtooth', 0.3), 300);
      setTimeout(() => playChord([220, 277, 330], 0.6, 'triangle', 0.35), 500);
      break;
  }
}

export function resumeAudioContext() {
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
}
