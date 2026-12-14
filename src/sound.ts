// Efectos de sonido sencillos con Web Audio (sin archivos externos)
import { store } from './storage';

let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine'): void {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function play(notes: [number, number, number][], type: OscillatorType = 'sine'): void {
  if (!store.get().sound) return;
  try {
    ctx ??= new AudioContext();
    notes.forEach(([f, s, d]) => tone(f, s, d, type));
  } catch {
    /* audio no disponible */
  }
}

export const sfx = {
  correct: () => play([[660, 0, 0.12], [880, 0.1, 0.2]]),
  wrong: () => play([[220, 0, 0.25]], 'triangle'),
  win: () => play([[523, 0, 0.15], [659, 0.13, 0.15], [784, 0.26, 0.15], [1047, 0.39, 0.35]]),
  click: () => play([[500, 0, 0.05]]),
};
