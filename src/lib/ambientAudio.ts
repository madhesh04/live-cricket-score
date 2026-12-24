// Procedural ambient audio generator using Web Audio API
// Creates calming ambient soundscape for break mode

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let oscillators: OscillatorNode[] = [];
let isPlaying = false;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return audioContext;
}

// Create a soft pad oscillator with envelope
function createPadOscillator(
  ctx: AudioContext, 
  frequency: number, 
  type: OscillatorType = 'sine',
  volume: number = 0.1
): OscillatorNode {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime);
  
  // Subtle vibrato for warmth
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(0.5, ctx.currentTime);
  lfoGain.gain.setValueAtTime(2, ctx.currentTime);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  lfo.start();
  
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 3);
  
  osc.connect(gain);
  gain.connect(masterGain!);
  
  return osc;
}

// Create ambient drone with multiple harmonics
function createAmbientDrone(ctx: AudioContext): OscillatorNode[] {
  const baseFreq = 65.41; // C2 - deep bass
  const frequencies = [
    baseFreq,           // Root
    baseFreq * 1.5,     // Perfect fifth
    baseFreq * 2,       // Octave
    baseFreq * 3,       // Octave + fifth
    baseFreq * 4,       // Two octaves
  ];
  
  const volumes = [0.08, 0.05, 0.04, 0.02, 0.01];
  
  return frequencies.map((freq, i) => 
    createPadOscillator(ctx, freq, 'sine', volumes[i])
  );
}

// Create high shimmer layer
function createShimmerLayer(ctx: AudioContext): OscillatorNode[] {
  const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5 - major chord
  
  return frequencies.map(freq => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2000, ctx.currentTime);
    filter.Q.setValueAtTime(1, ctx.currentTime);
    
    // Slow amplitude modulation
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.1 + Math.random() * 0.1, ctx.currentTime);
    lfoGain.gain.setValueAtTime(0.015, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start();
    
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 5);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain!);
    
    return osc;
  });
}

export function startAmbientAudio(): boolean {
  if (isPlaying) return true;
  
  try {
    const ctx = getAudioContext();
    
    // Resume context if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    
    // Create master gain
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 2);
    masterGain.connect(ctx.destination);
    
    // Create layers
    const droneOscs = createAmbientDrone(ctx);
    const shimmerOscs = createShimmerLayer(ctx);
    
    oscillators = [...droneOscs, ...shimmerOscs];
    
    // Start all oscillators
    oscillators.forEach(osc => osc.start());
    
    isPlaying = true;
    return true;
  } catch (error) {
    console.warn('Failed to start ambient audio:', error);
    return false;
  }
}

export function stopAmbientAudio(): void {
  if (!isPlaying || !masterGain || !audioContext) return;
  
  // Fade out
  masterGain.gain.linearRampToValueAtTime(0, audioContext.currentTime + 1);
  
  // Stop oscillators after fade
  setTimeout(() => {
    oscillators.forEach(osc => {
      try {
        osc.stop();
      } catch (e) {
        // Already stopped
      }
    });
    oscillators = [];
    masterGain = null;
    isPlaying = false;
  }, 1100);
}

export function setAmbientVolume(volume: number): void {
  if (masterGain && audioContext) {
    masterGain.gain.linearRampToValueAtTime(
      Math.max(0, Math.min(1, volume)), 
      audioContext.currentTime + 0.1
    );
  }
}

export function muteAmbientAudio(muted: boolean): void {
  setAmbientVolume(muted ? 0 : 0.3);
}

export function isAmbientPlaying(): boolean {
  return isPlaying;
}
