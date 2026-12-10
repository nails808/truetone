import { Injectable, signal, computed } from '@angular/core';
import { DEFAULT_NOTCH_FREQS, getPreset } from '../audio/presets';
import type { ProcessOptions } from '../audio/processor';
import {
  applyNotches,
  computePeaks,
  decodeAudioFile,
  extractChannels,
  type PipelineMeta,
} from '../audio/pipeline';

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
  bitDepth: 16;
}

export type Status = 'idle' | 'working' | 'done' | 'error';

export interface ResultInfo {
  url: string;
  name: string;
  size: number;
  ms: number;
}

export function settingsFromPreset(id: string): Settings {
  const p = getPreset(id);
  return {
    genre: p.id,
    watermarkLow: p.watermarkLow,
    watermarkHigh: p.watermarkHigh,
    reductionDb: p.reductionDb,
    propDecrease: p.propDecrease,
    strength: p.humaniseStrength,
    cents: p.humaniseCents,
    jitterMs: p.humaniseJitterMs,
    humanise: true,
    bitDepth: 16,
  };
}

export function toOptions(s: Settings): ProcessOptions {
  return {
    watermarkLow: s.watermarkLow,
    watermarkHigh: s.watermarkHigh,
    reductionDb: s.reductionDb,
    propDecrease: s.propDecrease,
    humanise: s.humanise,
    humaniseStrength: s.strength,
    humaniseCents: s.cents,
    humaniseJitterMs: s.jitterMs,
  };
}

function describe(progress: number): { stage: string; message: string } {
  if (progress < 0.18) return { stage: 'READ', message: 'Opening your song and checking its audio format.' };
  if (progress < 0.32) return { stage: 'ANALYSE', message: 'Checking the song for high-frequency watermark traces.' };
  if (progress < 0.46) return { stage: 'ANALYSE', message: 'Looking for narrow tones that may be watermark artifacts.' };
  if (progress < 0.58) return { stage: 'CLEAN', message: 'Reducing watermark-like tones while keeping the music.' };
  if (progress < 0.7) return { stage: 'CLEAN', message: 'Taming leftover noise and rough audio edges.' };
  if (progress < 0.9) return { stage: 'SHAPE', message: 'Applying your optional texture-variation setting.' };
  return { stage: 'WRITE', message: 'Saving the cleaned song as a 16-bit WAV file.' };
}

function outputName(input: string): string {
  return `${input.replace(/\.[^.]+$/, '')}-clean-16bit.wav`;
}

@Injectable({ providedIn: 'root' })
export class TruetoneStore {
  readonly file = signal<File | null>(null);
  readonly settings = signal<Settings>(settingsFromPreset('default'));
  readonly status = signal<Status>('idle');
  readonly progress = signal(0);
  readonly stage = signal('READY');
  readonly message = signal('Choose an AI-generated song to check for watermark-like tones and artifacts.');
  readonly error = signal<string | null>(null);
  readonly meta = signal<PipelineMeta | null>(null);
  readonly result = signal<ResultInfo | null>(null);
  readonly busy = computed(() => this.status() === 'working');

  private worker: Worker | null = null;
  private url: string | null = null;

  private teardown() {
    this.worker?.terminate();
    this.worker = null;
  }
  private revoke() {
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
  }

  setFile(f: File) {
    this.teardown();
    this.revoke();
    this.file.set(f);
    this.status.set('idle');
    this.progress.set(0);
    this.stage.set('READY');
    this.message.set('Song selected. Continue to choose a preset.');
    this.error.set(null);
    this.result.set(null);
    this.meta.set(null);
  }

  patch<K extends keyof Settings>(key: K, value: Settings[K]) {
    this.settings.update((s) => ({ ...s, [key]: value }));
  }

  applyPreset(id: string) {
    this.settings.update((s) => ({ ...settingsFromPreset(id), humanise: s.humanise }));
  }

  reset() {
    this.teardown();
    this.revoke();
    this.file.set(null);
    this.status.set('idle');
    this.progress.set(0);
    this.stage.set('READY');
    this.message.set('Choose an AI-generated song to check for watermark-like tones and artifacts.');
    this.error.set(null);
    this.meta.set(null);
    this.result.set(null);
  }

  cancel() {
    this.teardown();
    this.status.set('idle');
    this.progress.set(0);
    this.stage.set('READY');
    this.message.set('Cancelled. Choose a preset to try again.');
    this.error.set(null);
  }

  async run() {
    const file = this.file();
    if (!file || this.busy()) return;
    this.teardown();
    this.revoke();
    this.status.set('working');
    this.progress.set(0.03);
    this.stage.set('READ');
    this.message.set('Opening the file and reading the sound inside.');
    this.error.set(null);
    this.result.set(null);

    try {
      const buffer = await decodeAudioFile(file);
      this.meta.set({
        name: file.name,
        duration: buffer.duration,
        sampleRate: buffer.sampleRate,
        channels: buffer.numberOfChannels,
        peaks: computePeaks(buffer),
      });
      this.progress.set(0.1);
      this.message.set('Removing steady high-pitched hums.');

      const notched = await applyNotches(buffer, DEFAULT_NOTCH_FREQS);
      const channels = extractChannels(notched);
      this.progress.set(0.18);
      const info = describe(0.18);
      this.stage.set(info.stage);
      this.message.set(info.message);

      const worker = new Worker(new URL('../audio/processor.worker', import.meta.url), {
        type: 'module',
      });
      this.worker = worker;

      const done = new Promise<{ wav: ArrayBuffer; ms: number }>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent) => {
          const data = event.data as
            | { type: 'progress'; progress: number }
            | { type: 'done'; wav: ArrayBuffer; ms: number }
            | { type: 'error'; message: string };
          if (data.type === 'progress') {
            const global = 0.18 + data.progress * 0.78;
            const d = describe(global);
            this.progress.set(global);
            this.stage.set(d.stage);
            this.message.set(d.message);
          } else if (data.type === 'done') {
            resolve({ wav: data.wav, ms: data.ms });
          } else {
            reject(new Error(data.message));
          }
        };
        worker.onerror = (e) => reject(new Error(e.message || 'The audio worker crashed.'));
      });

      const transfers = channels.map((c) => c.buffer) as Transferable[];
      worker.postMessage(
        { channels, sampleRate: notched.sampleRate, options: toOptions(this.settings()), bitDepth: 16 },
        transfers,
      );

      const { wav, ms } = await done;
      this.teardown();
      const blob = new Blob([wav], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      this.url = url;
      this.result.set({ url, name: outputName(file.name), size: blob.size, ms });
      this.status.set('done');
      this.progress.set(1);
      this.stage.set('WRITE');
      this.message.set('All done — your cleaner track is ready.');
    } catch (err) {
      this.teardown();
      this.error.set(err instanceof Error ? err.message : String(err));
      this.status.set('error');
      this.stage.set('ERROR');
      this.message.set('Something went wrong while cleaning the track.');
    }
  }
}
