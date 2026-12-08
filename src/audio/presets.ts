export interface Preset {
  id: string;
  label: string;
  notes: string;
  watermarkLow: number;
  watermarkHigh: number;
  reductionDb: number;
  propDecrease: number;
  humaniseStrength: number;
  humaniseCents: number;
  humaniseJitterMs: number;
}

export const PRESETS: Preset[] = [
  {
    id: "default",
    label: "Balanced",
    notes: "Generic balanced settings — a safe starting point for any track.",
    watermarkLow: 14000,
    watermarkHigh: 20000,
    reductionDb: 28,
    propDecrease: 0.8,
    humaniseStrength: 0.55,
    humaniseCents: 6,
    humaniseJitterMs: 4,
  },
  {
    id: "house",
    label: "House",
    notes: "Tight high-band gate, keeps kick and bass punch, light humanise.",
    watermarkLow: 15500,
    watermarkHigh: 20000,
    reductionDb: 32,
    propDecrease: 0.88,
    humaniseStrength: 0.45,
    humaniseCents: 4.5,
    humaniseJitterMs: 2.8,
  },
  {
    id: "techno",
    label: "Techno",
    notes: "Aggressive high-band clean, minimal timing drift, keeps the machine feel.",
    watermarkLow: 16000,
    watermarkHigh: 20000,
    reductionDb: 34,
    propDecrease: 0.9,
    humaniseStrength: 0.38,
    humaniseCents: 3.5,
    humaniseJitterMs: 2.2,
  },
  {
    id: "folk",
    label: "Folk / Acoustic",
    notes: "Wider, milder gate with strong organic timing and pitch movement.",
    watermarkLow: 13000,
    watermarkHigh: 19000,
    reductionDb: 24,
    propDecrease: 0.72,
    humaniseStrength: 0.72,
    humaniseCents: 9,
    humaniseJitterMs: 5.5,
  },
  {
    id: "rock",
    label: "Rock",
    notes: "Balanced gate with medium humanise for live-band energy.",
    watermarkLow: 14000,
    watermarkHigh: 19500,
    reductionDb: 27,
    propDecrease: 0.78,
    humaniseStrength: 0.62,
    humaniseCents: 7.5,
    humaniseJitterMs: 4.5,
  },
  {
    id: "hiphop",
    label: "Hip-hop",
    notes: "Protects the low end, moderate high-band clean, light drum humanise.",
    watermarkLow: 15000,
    watermarkHigh: 19800,
    reductionDb: 30,
    propDecrease: 0.84,
    humaniseStrength: 0.48,
    humaniseCents: 5,
    humaniseJitterMs: 3.2,
  },
];

const PRESET_MAP: Record<string, Preset> = Object.fromEntries(
  PRESETS.map((p) => [p.id, p]),
);

export function getPreset(id: string): Preset {
  return PRESET_MAP[id] ?? PRESET_MAP.default;
}

/** Carriers commonly left behind by watermarking systems. */
export const DEFAULT_NOTCH_FREQS = [16000, 17500, 18500, 19000];
