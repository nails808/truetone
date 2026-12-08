export interface Settings {
  genre: string;
  watermarkLow: number;
  watermarkHigh: number;
  reductionDb: number;
  propDecrease: number;
  strength: number;
  cents: number;
  jitterMs: number;
  humanise: boolean;
  bitDepth: 16 | 24;
}
