// make-audio-v2.mjs — synthesize the festive countdown soundtrack for
// nine-seconds v2, written by hand in this session.
//
// What it makes (48 kHz stereo 16-bit WAV, exactly 6.5 s):
// - 8 countdown beeps at v1's own beep times, rising in pitch (700 -> 1330 Hz)
// - a rising whoosh + sparkle arpeggio (C6 E6 G6 C7) at the last-entry
//   steal (t = 5.25 s)
// - a deep 55 Hz boom when the board LOCKs (t = 6.0 s)
// No network, no dependencies, no randomness except the boom's noise burst.

import { writeFileSync } from "node:fs";

const SR = 48000;
const DUR = 6.5;
const N = Math.floor(SR * DUR);
const out = new Float32Array(N * 2); // stereo, interleaved

function put(idx, s) {
  if (idx >= 0 && idx < out.length) {
    out[idx] += s;
    out[idx + 1] += s;
  }
}

// Short sine blip with a harmonic and a fast attack / exponential decay.
function addBeep(t0, dur, freq, amp) {
  const start = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.min(1, i / (0.005 * SR)) * Math.exp(-14 * t);
    const s =
      (Math.sin(2 * Math.PI * freq * t) +
        0.25 * Math.sin(2 * Math.PI * freq * 2 * t)) *
      amp *
      env;
    put((start + i) * 2, s);
  }
}

// Rising-frequency sweep with proper phase accumulation.
function addSweep(t0, dur, f0, f1, amp) {
  const start = Math.floor(t0 * SR);
  const len = Math.floor(dur * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const frac = i / len;
    const f = f0 + (f1 - f0) * frac;
    phase += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / (0.01 * SR)) * Math.exp(-3 * frac);
    put((start + i) * 2, Math.sin(phase) * amp * env);
  }
}

// Deep boom: 55 Hz sine with a slow decay plus a lowpassed noise thump.
function addBoom(t0) {
  const start = Math.floor(t0 * SR);
  const len = Math.floor(0.7 * SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SR;
    const env = Math.exp(-5 * t);
    const sine = Math.sin(2 * Math.PI * 55 * t) * 0.9 * env;
    const noise = Math.random() * 2 - 1;
    lp += 0.08 * (noise - lp); // one-pole lowpass
    put((start + i) * 2, sine + lp * 0.5 * Math.exp(-30 * t));
  }
}

// --- the track ---
const beepTimes = [0.09, 0.86, 1.6, 2.35, 3.11, 3.85, 4.6, 5.34];
beepTimes.forEach((t, i) => addBeep(t, 0.09, 700 + i * 90, 0.5));
addSweep(5.25, 0.35, 500, 1800, 0.35);
[1046.5, 1318.5, 1568, 2093].forEach((f, i) =>
  addBeep(5.32 + i * 0.12, 0.14, f, 0.4),
);
addBoom(6.0);

// Soft-clip + normalize to a 0.89 peak so the mix never clips.
let peak = 0;
for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
const gain = peak > 0 ? 0.89 / peak : 1;
const pcm = new Int16Array(N * 2);
for (let i = 0; i < out.length; i++) {
  pcm[i] = Math.max(-32767, Math.min(32767, Math.round(Math.tanh(out[i] * gain) * 32767)));
}

// --- minimal WAV writer (PCM16, stereo) ---
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + pcm.length * 2, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(2, 22); // stereo
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(pcm.length * 2, 40);

writeFileSync("/tmp/audio-v2.wav", Buffer.concat([header, Buffer.from(pcm.buffer)]));
console.log(`wrote /tmp/audio-v2.wav (${N} samples, peak ${peak.toFixed(3)})`);
