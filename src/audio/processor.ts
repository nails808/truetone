import { FFT } from "./fft";

export interface ProcessOptions {
  watermarkLow: number;
  watermarkHigh: number;
  reductionDb: number;
  propDecrease: number;
  humanise: boolean;
  humaniseStrength: number;
  humaniseCents: number;
  humaniseJitterMs: number;
}

const N_FFT = 2048;
const HOP = 512;
const BINS = N_FFT / 2 + 1;

const WINDOW = (() => {
  const w = new Float32Array(N_FFT);
  for (let i = 0; i < N_FFT; i++) {
    w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N_FFT);
  }
  return w;
})();

const WINDOW_SQ = (() => {
  const w = new Float32Array(N_FFT);
  for (let i = 0; i < N_FFT; i++) w[i] = WINDOW[i] * WINDOW[i];
  return w;
})();

const fft = new FFT(N_FFT);

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function percentile(sorted: Float32Array, p: number): number {
  if (sorted.length === 0) return 0;
  const pos = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  const frac = pos - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/** Moving-average smoothing, used in place of a Savitzky–Golay filter. */
function smoothInto(src: Float32Array, dst: Float32Array, radius: number): void {
  const n = src.length;
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + src[i];
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - radius);
    const hi = Math.min(n - 1, i + radius);
    dst[i] = (prefix[hi + 1] - prefix[lo]) / (hi - lo + 1);
  }
}

/** Linear interpolation that returns 0 outside the array (matches np.interp). */
function interpZero(arr: Float32Array, x: number): number {
  if (arr.length < 2) return 0;
  if (x <= 0 || x >= arr.length - 1) return 0;
  const i = Math.floor(x);
  const frac = x - i;
  return arr[i] * (1 - frac) + arr[i + 1] * frac;
}

function makeNorm(total: number): Float32Array {
  // The overlap-add loop fills this once per channel. Keep normalization
  // channel-local; sharing it between channels changes their output gain.
  return new Float32Array(total);
}

/**
 * Apply slow, continuous timing drift. Unlike moving fixed-size blocks, a
 * smoothed delay curve doesn't insert zero-filled edges or create hard seams.
 */
function applyTimingVariation(
  samples: Float32Array,
  sampleRate: number,
  maxDelayMs: number,
  seed: number,
): Float32Array {
  const maxDelay = Math.round((maxDelayMs / 1000) * sampleRate);
  if (maxDelay < 1 || samples.length < 4) return samples;

  const controlHop = Math.max(1, Math.round(sampleRate * 0.05));
  const controls = new Float32Array(Math.ceil(samples.length / controlHop) + 1);
  const rng = mulberry32(seed);
  for (let i = 0; i < controls.length; i++) {
    controls[i] = (rng() * 2 - 1) * maxDelay;
  }

  // Smooth the random control points to avoid rapid delay changes (which
  // would sound like pitch flutter rather than subtle timing variation).
  const smooth = new Float32Array(controls.length);
  smoothInto(controls, smooth, 6);

  const output = new Float32Array(samples.length);
  const fadeLength = Math.min(Math.round(sampleRate * 0.08), samples.length >> 1);

  for (let i = 0; i < samples.length; i++) {
    const controlPos = i / controlHop;
    const controlIndex = Math.floor(controlPos);
    const fraction = controlPos - controlIndex;
    const a = smooth[Math.min(controlIndex, smooth.length - 1)];
    const b = smooth[Math.min(controlIndex + 1, smooth.length - 1)];
    let delay = a + (b - a) * fraction;

    // Start and end at zero delay to avoid boundary discontinuities.
    if (fadeLength > 0) {
      const edge = Math.min(1, i / fadeLength, (samples.length - 1 - i) / fadeLength);
      const fade = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, edge));
      delay *= fade;
    }

    const readPos = clamp(i + delay, 0, samples.length - 1);
    const index = Math.floor(readPos);
    const t = readPos - index;
    const p0 = samples[Math.max(0, index - 1)];
    const p1 = samples[index];
    const p2 = samples[Math.min(samples.length - 1, index + 1)];
    const p3 = samples[Math.min(samples.length - 1, index + 2)];

    // Cubic interpolation keeps the delay smooth without the high-frequency
    // loss of linear interpolation.
    const c0 = p1;
    const c1 = 0.5 * (p2 - p0);
    const c2 = p0 - 2.5 * p1 + 2 * p2 - 0.5 * p3;
    const c3 = 0.5 * (p3 - p0) + 1.5 * (p1 - p2);
    output[i] = ((c3 * t + c2) * t + c1) * t + c0;
  }

  return output;
}

/**
 * Process one channel with a single STFT pass pair:
 *   pass 1 – gather band energies + per-bin noise floor
 *   pass 2 – gate, spectral subtraction, pitch humanise, overlap-add
 */
function processChannel(
  input: Float32Array,
  sampleRate: number,
  opts: ProcessOptions,
  seed: number,
  norm: Float32Array,
  onProgress: (fraction: number) => void,
): Float32Array {
  const n = N_FFT;
  const hop = HOP;
  const half = n >> 1;

  const pad = n;
  const total = input.length + pad * 2;
  const padded = new Float32Array(total);
  padded.set(input, pad);
  const frames = Math.max(1, Math.floor((total - n) / hop) + 1);

  const bandLo = clamp(Math.round((opts.watermarkLow * n) / sampleRate), 0, half);
  const bandHi = clamp(Math.round((opts.watermarkHigh * n) / sampleRate), 0, half);

  const re = new Float32Array(n);
  const im = new Float32Array(n);
  const mag = new Float32Array(BINS);
  const phase = new Float32Array(BINS);
  const processed = new Float32Array(BINS);
  const shifted = new Float32Array(BINS);

  // ---- pass 1: statistics ------------------------------------------------
  const bandEnergy = new Float32Array(frames);
  const binMin = new Float32Array(BINS).fill(Number.POSITIVE_INFINITY);

  for (let f = 0; f < frames; f++) {
    const off = f * hop;
    for (let i = 0; i < n; i++) {
      re[i] = padded[off + i] * WINDOW[i];
      im[i] = 0;
    }
    fft.transform(re, im);

    let sum = 0;
    let count = 0;
    for (let k = 0; k < BINS; k++) {
      const m = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      if (m < binMin[k]) binMin[k] = m;
      if (k >= bandLo && k <= bandHi) {
        sum += m;
        count++;
      }
    }
    bandEnergy[f] = count > 0 ? sum / count : 0;
    if ((f & 511) === 0) onProgress((0.4 * f) / frames);
  }

  const sorted = Float32Array.from(bandEnergy).sort();
  const threshold =
    percentile(sorted, 15) * Math.pow(10, opts.reductionDb / 20) + 1e-9;

  const noiseFloor = new Float32Array(BINS);
  for (let k = 0; k < BINS; k++) noiseFloor[k] = binMin[k] * 1.5;

  // ---- humanise prep -----------------------------------------------------
  const ratio = Math.pow(2, opts.humaniseCents / 1200);
  const activeHumanise = opts.humanise && opts.humaniseStrength >= 0.05;
  const phaseMod = new Float32Array(frames);
  if (activeHumanise) {
    const rng = mulberry32(seed);
    const raw = new Float32Array(frames);
    let acc = 0;
    for (let f = 0; f < frames; f++) {
      acc += (rng() * 2 - 1) * 0.01 * opts.humaniseStrength;
      raw[f] = acc;
    }
    smoothInto(raw, phaseMod, 15);
  }

  // ---- pass 2: process ---------------------------------------------------
  const acc = new Float32Array(total);
  const envRate = sampleRate / hop / 5.1;

  for (let f = 0; f < frames; f++) {
    const off = f * hop;
    for (let i = 0; i < n; i++) {
      re[i] = padded[off + i] * WINDOW[i];
      im[i] = 0;
    }
    fft.transform(re, im);

    for (let k = 0; k < BINS; k++) {
      mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
      phase[k] = Math.atan2(im[k], re[k]);
    }

    let be = 0;
    let cnt = 0;
    for (let k = bandLo; k <= bandHi; k++) {
      be += mag[k];
      cnt++;
    }
    be = cnt > 0 ? be / cnt : 0;
    const gate = cnt > 0 ? Math.pow(Math.min(1, be / threshold), 1.8) : 1;

    for (let k = 0; k < BINS; k++) {
      let m = mag[k];
      if (k >= bandLo && k <= bandHi) m *= gate;
      if (m > 0) {
        const gain = 1 - opts.propDecrease * (noiseFloor[k] / m);
        m *= clamp(gain, 0, 1);
      }
      processed[k] = m;
    }

    if (activeHumanise) {
      const shiftBins = phaseMod[f] * 0.5;
      for (let k = 0; k < BINS; k++) {
        shifted[k] = interpZero(processed, (k - shiftBins) / ratio);
      }
    } else {
      shifted.set(processed);
    }

    const env =
      1 + 0.04 * opts.humaniseStrength * Math.sin((2 * Math.PI * f) / envRate);
    for (let k = 0; k < BINS; k++) {
      const m = shifted[k] * env;
      re[k] = m * Math.cos(phase[k]);
      im[k] = m * Math.sin(phase[k]);
    }

    // Rebuild the conjugate-symmetric upper half for a real inverse.
    im[0] = 0;
    im[half] = 0;
    for (let k = 1; k < half; k++) {
      re[n - k] = re[k];
      im[n - k] = -im[k];
    }

    fft.inverse(re, im);
    for (let i = 0; i < n; i++) {
      acc[off + i] += re[i] * WINDOW[i];
      norm[off + i] += WINDOW_SQ[i];
    }
    if ((f & 255) === 0) onProgress(0.4 + (0.55 * f) / frames);
  }

  // ---- overlap-add + trim ------------------------------------------------
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const nrm = norm[pad + i];
    out[i] = nrm > 1e-8 ? acc[pad + i] / nrm : 0;
  }

  // ---- time domain: jitter, DC removal, soft clip, normalise -------------
  const varied = activeHumanise && opts.humaniseJitterMs > 0
    ? applyTimingVariation(
        out,
        sampleRate,
        opts.humaniseJitterMs * opts.humaniseStrength,
        seed ^ 0x5f3759df,
      )
    : out;

  let mean = 0;
  for (let i = 0; i < varied.length; i++) mean += varied[i];
  mean /= varied.length || 1;

  let peak = 0;
  for (let i = 0; i < varied.length; i++) {
    const v = Math.tanh((varied[i] - mean) * 1.05) / 1.05;
    out[i] = v;
    const a = Math.abs(v);
    if (a > peak) peak = a;
  }
  if (peak > 0.98) {
    const scale = 0.98 / peak;
    for (let i = 0; i < out.length; i++) out[i] *= scale;
  }

  onProgress(1);
  return out;
}

export function processAudio(
  channels: Float32Array[],
  sampleRate: number,
  opts: ProcessOptions,
  onProgress: (progress: number) => void,
): Float32Array[] {
  const total = Math.max(1, channels.length);
  const results: Float32Array[] = [];

  for (let ch = 0; ch < channels.length; ch++) {
    const out = processChannel(
      channels[ch],
      sampleRate,
      opts,
      0x9e3779b9 + ch * 0x85ebca6b,
      makeNorm(channels[ch].length + N_FFT * 2),
      (local) => onProgress(((ch + local) / total) * 0.92),
    );
    results.push(out);
  }

  return results;
}
