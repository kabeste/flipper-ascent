// Tiny WebAudio synth, trimmed from Flipper Frenzy, plus recorded sounds from assets/sounds/.
import hordeWav from '../assets/sounds/horde.wav?url';
import angelMp3 from '../assets/sounds/angel.mp3?url';
import hauntingMemories from '../assets/music/haunting-memories.mp3?url';
import oneSideOrTheOther from '../assets/music/one-side-or-the-other.mp3?url';
import belowZero from '../assets/music/below-zero.mp3?url';
import laughStinker from '../assets/sounds/laugh-stinker.wav?url';
import laughRosalee from '../assets/sounds/laugh-rosalee.wav?url';
import laughXerxes from '../assets/sounds/laugh-xerxes.wav?url';

let ctx = null;
const SAMPLES = {
  horde: hordeWav,
  angel: angelMp3,
  'laugh-stinker': laughStinker,
  'laugh-rosalee': laughRosalee,
  'laugh-xerxes': laughXerxes,
  'music-inferno': hauntingMemories,
  'music-mortal': oneSideOrTheOther,
  'music-firmament': belowZero,
};
const decoded = {}; // name -> AudioBuffer, or a promise of one while it loads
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
      musicBus = ctx.createGain();
      musicBus.gain.value = muted ? 0 : MUSIC_VOL;
      musicBus.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }
  if (ctx?.state === 'suspended') ctx.resume();
  if (ctx) for (const name of Object.keys(SAMPLES)) load(name);
  syncMusic();
}

/** Fetches and decodes a recorded sound once; later calls reuse it. */
function load(name) {
  if (!decoded[name]) {
    decoded[name] = fetch(SAMPLES[name])
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => (decoded[name] = buf))
      .catch(() => (decoded[name] = null));
  }
  return decoded[name];
}

/** Plays a recorded sound; one still loading (the first click turns sound on) plays once it's ready. */
function sample(name, vol = 1) {
  if (!ctx || muted) return;
  const buf = decoded[name];
  if (buf && !(buf instanceof AudioBuffer)) {
    const asked = ctx.currentTime;
    buf.then?.(() => { if (ctx.currentTime - asked < 1) sample(name, vol); });
    return;
  }
  if (!buf || ctx.state !== 'running') return;
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  g.gain.value = vol;
  src.connect(g).connect(master);
  src.start();
}

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  if (musicBus) musicBus.gain.setTargetAtTime(muted ? 0 : MUSIC_VOL, ctx.currentTime, 0.05);
  return muted;
}

// Music: one looping track at a time, by zone ('inferno' for the title and the Inferno tables,
// 'mortal' for Mortal Realm and the tables above it, 'firmament' for the Firmament, or null for silence). Each pass of the loop fades in over its first FADE seconds and out over its
// last, and the next pass starts as this one fades out, so the seam is a soft crossfade. Changing
// track fades the old one out over a second.
const MUSIC_VOL = 0.175; // under the effects
const FADE = 1.5;
let musicBus = null;
let wanted = null;
let playing = null; // { name, gain, sources, timer }

/** Asks for a zone's track, or null for none; calling it again with the same one changes nothing. */
export function playMusic(name) {
  if (name === wanted) return;
  wanted = name;
  syncMusic();
}

function syncMusic() {
  if (!ctx || ctx.state !== 'running' || playing?.name === wanted) return;
  if (playing) stopTrack(playing);
  playing = null;
  if (!wanted) return;
  const key = `music-${wanted}`;
  if (!(decoded[key] instanceof AudioBuffer)) {
    Promise.resolve(load(key)).then(() => { if (decoded[key] instanceof AudioBuffer) syncMusic(); });
    return;
  }
  const gain = ctx.createGain();
  gain.connect(musicBus);
  playing = { name: wanted, key, gain, sources: [], timer: 0 };
  loopFrom(playing, ctx.currentTime + 0.05);
}

/** One pass of the loop starting at `t`, faded at both ends; it queues the next pass. */
function loopFrom(track, t) {
  const buf = decoded[track.key];
  const end = t + buf.duration;
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + FADE);
  g.gain.setValueAtTime(1, end - FADE);
  g.gain.linearRampToValueAtTime(0, end);
  src.connect(g).connect(track.gain);
  src.start(t);
  src.stop(end + 0.05);
  track.sources = [...track.sources.filter((s) => s.endsAt > ctx.currentTime), Object.assign(src, { endsAt: end })];
  const next = end - FADE;
  track.timer = setTimeout(() => { if (playing === track) loopFrom(track, next); }, Math.max(0, (next - ctx.currentTime - 2) * 1000));
}

/** Holds the music down to a third for `seconds`, so a sound can be heard over it, then brings it back. */
function duckMusic(seconds) {
  if (!musicBus || muted) return;
  const now = ctx.currentTime;
  const g = musicBus.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(MUSIC_VOL / 3, now + 0.3);
  g.setValueAtTime(MUSIC_VOL / 3, now + seconds - 1);
  g.linearRampToValueAtTime(MUSIC_VOL, now + seconds + 1);
}

function stopTrack(track) {
  clearTimeout(track.timer);
  const now = ctx.currentTime;
  track.gain.gain.setValueAtTime(track.gain.gain.value, now);
  track.gain.gain.linearRampToValueAtTime(0, now + 1);
  for (const s of track.sources) { try { s.stop(now + 1.05); } catch { /* already stopped */ } }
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
  ascend: () => { duckMusic(8); sample('angel', 2.5); }, // turning into an angel: a recording, louder, with the music held down under it
  saved: () => [330, 440].forEach((f, i) => tone(f, 0.15, { type: 'square', vol: 0.2, delay: i * 0.08 })),
  crystal: () => [880, 1175, 1568].forEach((f, i) => tone(f, 0.18, { type: 'sine', vol: 0.25, delay: i * 0.05 })),
  shield: () => [523, 784].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.3, delay: i * 0.1 })),
  slow: () => tone(600, 1.2, { type: 'sine', vol: 0.25, slide: -450 }),
  buy: () => [440, 660].forEach((f, i) => tone(f, 0.12, { type: 'square', vol: 0.18, delay: i * 0.07 })),
  nope: () => tone(120, 0.15, { type: 'sawtooth', vol: 0.2 }),
  drain: () => tone(220, 0.7, { type: 'sawtooth', vol: 0.25, slide: -180 }), // falling to the table below
  horde: () => sample('horde'), // draining into the horde: a recording
  laugh: (who) => sample(`laugh-${who}`), // a climber clicked on the title screen
  gameOver: () => [220, 185, 147, 98].forEach((f, i) => tone(f, 0.5, { type: 'sawtooth', vol: 0.22, delay: i * 0.22 })),
  landed: () => [220, 262, 330, 440].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.35, delay: i * 0.09 })),
};
