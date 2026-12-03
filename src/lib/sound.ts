"use client";
// All sounds are synthesised with the Web Audio API: no audio files to load,
// nothing to license, and they stay crisp at any volume.

export type Sfx =
  | "move"
  | "capture"
  | "castle"
  | "check"
  | "promote"
  | "illegal"
  | "correct"
  | "wrong"
  | "solved"
  | "complete"
  | "hint"
  | "select";

const STORAGE_KEY = "fdcp:muted";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;
const listeners = new Set<() => void>();

export function isMuted(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(STORAGE_KEY) === "1";
}

export function setMuted(m: boolean) {
  localStorage.setItem(STORAGE_KEY, m ? "1" : "0");
  listeners.forEach((l) => l());
}

export function subscribeMuted(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    // Browsers keep audio silent until the first tap or key press, so a sound
    // asked for during page load (the opponent's setup move) could not play
    // anyway. Building the context then only blocks the main thread.
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    const len = Math.floor(ctx.sampleRate * 0.25);
    noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Call from a user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  audio();
}

/** A short wooden knock: filtered noise for the click, a sine for the body. */
function knock(a: AudioContext, t: number, opts: { freq?: number; body?: number; gain?: number; decay?: number } = {}) {
  const { freq = 1700, body = 190, gain = 1, decay = 0.07 } = opts;
  const src = a.createBufferSource();
  src.buffer = noise;
  const bp = a.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = 3.2;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9 * gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  src.connect(bp).connect(g).connect(master!);
  src.start(t);
  src.stop(t + decay + 0.02);

  const o = a.createOscillator();
  o.type = "sine";
  o.frequency.setValueAtTime(body * 1.6, t);
  o.frequency.exponentialRampToValueAtTime(body, t + 0.03);
  const og = a.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.5 * gain, t + 0.003);
  og.gain.exponentialRampToValueAtTime(0.0001, t + decay * 1.4);
  o.connect(og).connect(master!);
  o.start(t);
  o.stop(t + decay * 1.5 + 0.02);
}

function tone(
  a: AudioContext,
  t: number,
  freq: number,
  dur: number,
  opts: { type?: OscillatorType; gain?: number; attack?: number; to?: number } = {},
) {
  const { type = "sine", gain = 0.3, attack = 0.006, to } = opts;
  const o = a.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Soft bell: fundamental plus an inharmonic partial. */
function bell(a: AudioContext, t: number, freq: number, dur = 0.6, gain = 0.22) {
  tone(a, t, freq, dur, { gain, attack: 0.004 });
  tone(a, t, freq * 2.76, dur * 0.45, { gain: gain * 0.25, attack: 0.002 });
  tone(a, t, freq * 2, dur * 0.6, { gain: gain * 0.18, attack: 0.003, type: "triangle" });
}

export function play(kind: Sfx) {
  if (isMuted()) return;
  const a = audio();
  if (!a || !master) return;
  const t = a.currentTime + 0.005;
  switch (kind) {
    case "move":
      knock(a, t);
      break;
    case "capture":
      knock(a, t, { freq: 2300, body: 150, gain: 1.15, decay: 0.09 });
      knock(a, t + 0.028, { freq: 1500, body: 120, gain: 0.7, decay: 0.08 });
      break;
    case "castle":
      knock(a, t);
      knock(a, t + 0.1, { freq: 1900, gain: 0.85 });
      break;
    case "check":
      knock(a, t, { gain: 1.05 });
      tone(a, t + 0.01, 988, 0.16, { type: "triangle", gain: 0.16 });
      tone(a, t + 0.01, 1480, 0.12, { gain: 0.06 });
      break;
    case "promote":
      knock(a, t);
      tone(a, t + 0.05, 1047, 0.12, { type: "triangle", gain: 0.16 });
      tone(a, t + 0.12, 1568, 0.22, { type: "triangle", gain: 0.16 });
      break;
    case "illegal":
      tone(a, t, 150, 0.12, { type: "square", gain: 0.05 });
      tone(a, t, 155, 0.12, { type: "sawtooth", gain: 0.03 });
      break;
    case "select":
      knock(a, t, { freq: 3200, body: 400, gain: 0.25, decay: 0.03 });
      break;
    case "hint":
      tone(a, t, 660, 0.25, { type: "sine", gain: 0.12 });
      tone(a, t + 0.08, 880, 0.3, { type: "sine", gain: 0.1 });
      break;
    case "correct":
      bell(a, t, 1318.5, 0.45, 0.16);
      break;
    case "wrong":
      tone(a, t, 330, 0.16, { type: "triangle", gain: 0.22, to: 300 });
      tone(a, t + 0.11, 233, 0.24, { type: "triangle", gain: 0.22, to: 210 });
      break;
    case "solved":
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(a, t + i * 0.075, f, 0.7, 0.14));
      break;
    case "complete":
      [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(a, t + i * 0.09, f, 1.1, 0.13));
      tone(a, t + 0.5, 261.63, 1.2, { type: "triangle", gain: 0.08, attack: 0.05 });
      break;
  }
}
