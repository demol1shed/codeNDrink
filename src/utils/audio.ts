// Created lazily so no autoplay warning appears before the first user gesture.
let ctx: AudioContext | undefined;

function tone(from: number, to: number, duration: number, delay = 0, type: OscillatorType = 'sine') {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  osc.frequency.exponentialRampToValueAtTime(to, start + duration);
  gain.gain.setValueAtTime(0.15, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration);
}

// Call these from user-initiated handlers (click, key press).
export const playBoing = () => tone(150, 600, 0.3, 0, 'triangle');

export const playFailTrombone = () => {
  tone(233, 220, 0.25, 0, 'sawtooth');
  tone(220, 207, 0.25, 0.25, 'sawtooth');
  tone(207, 150, 0.6, 0.5, 'sawtooth');
};

export const playTick = () => tone(1000, 900, 0.05, 0, 'square');

export const playSuccess = () => {
  tone(523, 523, 0.12);
  tone(659, 659, 0.12, 0.12);
  tone(784, 784, 0.25, 0.24);
};
