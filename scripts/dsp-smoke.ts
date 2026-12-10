import { processAudio, type ProcessOptions } from "../src/app/audio/processor";
import { encodeWav } from "../src/app/audio/wav";

const sr = 44100;
const seconds = 2;
const n = sr * seconds;
const left = new Float32Array(n);
const right = new Float32Array(n);
let rngState = 123456789;
const rand = () => {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
};

for (let i = 0; i < n; i++) {
  const t = i / sr;
  const music = 0.3 * Math.sin(2 * Math.PI * 440 * t) + 0.15 * Math.sin(2 * Math.PI * 220 * t);
  const watermark = 0.02 * Math.sin(2 * Math.PI * 17500 * t);
  const noise = (rand() * 2 - 1) * 0.01;
  left[i] = music + watermark + noise;
  right[i] = music * 0.9 + watermark + noise;
}

function toneAmp(x: Float32Array, freq: number): number {
  const w = (2 * Math.PI * freq) / sr;
  let re = 0;
  let im = 0;
  for (let i = 0; i < x.length; i++) {
    re += x[i] * Math.cos(w * i);
    im += x[i] * Math.sin(w * i);
  }
  return (Math.hypot(re, im) * 2) / x.length;
}

const opts: ProcessOptions = {
  watermarkLow: 15000,
  watermarkHigh: 20000,
  reductionDb: 30,
  propDecrease: 0.8,
  humanise: true,
  humaniseStrength: 0.5,
  humaniseCents: 5,
  humaniseJitterMs: 3,
};

const before = toneAmp(left, 17500);
const out = processAudio([left, right], sr, opts, () => {});
const after = toneAmp(out[0], 17500);

let finite = true;
let peak = 0;
let maxAdjacentDelta = 0;
for (const ch of out) {
  if (ch.length !== n) throw new Error(`length mismatch: ${ch.length} vs ${n}`);
  for (let i = 0; i < ch.length; i++) {
    if (!Number.isFinite(ch[i])) finite = false;
    const a = Math.abs(ch[i]);
    if (a > peak) peak = a;
    if (i > 0) maxAdjacentDelta = Math.max(maxAdjacentDelta, Math.abs(ch[i] - ch[i - 1]));
  }
}
if (maxAdjacentDelta > 0.15) {
  throw new Error(`unexpected sample discontinuity: ${maxAdjacentDelta.toFixed(4)}`);
}

const wav = encodeWav(out, sr, 16);
const view = new DataView(wav);
const riff = String.fromCharCode(...new Uint8Array(wav, 0, 4));
const wave = String.fromCharCode(...new Uint8Array(wav, 8, 4));
const dataSize = view.getUint32(40, true);

console.log("channels:      ", out.length);
console.log("length ok:     ", out.every((c) => c.length === n));
console.log("all finite:    ", finite);
console.log("peak:          ", peak.toFixed(4));
console.log("watermark amp: ", before.toFixed(5), "->", after.toFixed(5));
console.log("attenuation:   ", (20 * Math.log10(after / before)).toFixed(1), "dB");
console.log("max sample step:", maxAdjacentDelta.toFixed(4));
console.log("wav header:    ", riff, wave, "data", dataSize, "expected", n * 2 * 2);
