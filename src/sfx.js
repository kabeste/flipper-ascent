// Tiny WebAudio synth, trimmed from Flipper Frenzy. No audio files.
let ctx = null;
let master = null;
let muted = false;

/** Browsers only allow sound after a key press or click, so call this from one. */
export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }
  if (ctx?.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, { type = 'square', vol = 0.5, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  flipper: () => tone(140, 0.06, { type: 'triangle', vol: 0.4, slide: -60 }),
  bumper: () => tone(330, 0.14, { type: 'square', vol: 0.22, slide: 180 }),
  sling: () => tone(240, 0.08, { type: 'sawtooth', vol: 0.2, slide: 160 }),
  wall: () => tone(90, 0.04, { type: 'triangle', vol: 0.15 }),
  jump: () => tone(260, 0.16, { type: 'triangle', vol: 0.45, slide: 420 }),
  launch: (p) => tone(120 + p * 200, 0.25, { type: 'sawtooth', vol: 0.25, slide: 600 }),
  step: () => tone(110, 0.04, { type: 'triangle', vol: 0.3 }),
  gate: ({ open }) => tone(open ? 520 : 300, 0.25, { type: 'triangle', vol: 0.25, slide: open ? 260 : -120 }),
  door: (isOpen) => tone(isOpen ? 180 : 260, 0.18, { type: 'triangle', vol: 0.3, slide: isOpen ? 120 : -140 }),
  target: () => tone(520, 0.12, { type: 'square', vol: 0.2, slide: -300 }),
  targetUp: () => tone(300, 0.08, { type: 'triangle', vol: 0.15, slide: 200 }),
  ascend: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.9, { type: 'sine', vol: 0.3, delay: i * 0.18 })),
  saved: () => [330, 440].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.2, delay: i * 0.08 })),
  crystal: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.25, delay: i * 0.05 })),
  shield: () => [523, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.3, delay: i * 0.1 })),
  slow: () => tone(600, 1.2, { type: 'sine', vol: 0.25, slide: -450 }),
  buy: () => [440, 660].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.18, delay: i * 0.07 })),
  nope: () => tone(120, 0.15, { type: 'sawtooth', vol: 0.2 }),
  drain: () => tone(220, 0.7, { type: 'sawtooth', vol: 0.25, slide: -180 }),
  gameOver: () => [220, 185, 147, 98].forEach((f, i) => tone(f, 0.5, { type: 'sawtooth', vol: 0.22, delay: i * 0.22 })),
  landed: () => [220, 262, 330, 440].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.35, delay: i * 0.09 })),
};
