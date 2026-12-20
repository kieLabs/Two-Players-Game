export type PlayerActionDetail = { player: 1 | 2; action: string };

export function emitArenaScore(scores: [number, number], message?: string) {
  window.dispatchEvent(new CustomEvent('arena-score', { detail: { scores, message } }));
}

let sharedAudioContext: AudioContext | null = null;

export function playSynth(enabled: boolean, frequency = 540, duration = 0.055) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    sharedAudioContext ??= new AudioContextClass();
    const context = sharedAudioContext;
    if (context.state === 'suspended') void context.resume();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);
    gain.gain.setValueAtTime(0.055, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain); gain.connect(context.destination);
    oscillator.start(); oscillator.stop(context.currentTime + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  } catch { /* Sound is an optional enhancement. */ }
}

export function safeRandom(max: number) { return Math.floor(Math.random() * max); }
