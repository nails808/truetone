export interface PipelineMeta {
  name: string;
  duration: number;
  sampleRate: number;
  channels: number;
  peaks: Float32Array;
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) out += String.fromCharCode(view.getUint8(offset + i));
  return out;
}

/** Best-effort native sample-rate sniff for WAV and MP3. */
export function sniffSampleRate(bytes: ArrayBuffer): number | null {
  if (bytes.byteLength < 12) return null;
  const view = new DataView(bytes);
  const u8 = new Uint8Array(bytes);

  if (readAscii(view, 0, 4) === "RIFF" && readAscii(view, 8, 4) === "WAVE") {
    let off = 12;
    while (off + 8 <= bytes.byteLength) {
      const id = readAscii(view, off, 4);
      const size = view.getUint32(off + 4, true);
      if (id === "fmt " && off + 16 <= bytes.byteLength) {
        return view.getUint32(off + 12, true);
      }
      off += 8 + size + (size & 1);
    }
    return null;
  }

  // MP3: skip an ID3v2 tag, then find the first frame sync.
  let off = 0;
  if (u8[0] === 0x49 && u8[1] === 0x44 && u8[2] === 0x33) {
    const size = (u8[6] << 21) | (u8[7] << 14) | (u8[8] << 7) | u8[9];
    off = 10 + size;
  }
  const rates = [44100, 48000, 32000];
  const limit = Math.min(u8.length - 4, off + 200000);
  for (; off < limit; off++) {
    if (u8[off] === 0xff && (u8[off + 1] & 0xe0) === 0xe0) {
      const versionBits = (u8[off + 1] >> 3) & 0x03;
      const srIndex = (u8[off + 2] >> 2) & 0x03;
      if (versionBits === 1 || srIndex === 3) continue;
      let rate = rates[srIndex];
      if (versionBits === 2) rate /= 2;
      else if (versionBits === 0) rate /= 4;
      return rate;
    }
  }
  return null;
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const bytes = await file.arrayBuffer();
  const rate = sniffSampleRate(bytes) ?? 44100;
  const ctx = new OfflineAudioContext(1, 1, rate);
  return await ctx.decodeAudioData(bytes.slice(0));
}

export async function applyNotches(
  buffer: AudioBuffer,
  freqs: number[],
): Promise<AudioBuffer> {
  const usable = freqs.filter((f) => f > 0 && f < buffer.sampleRate / 2);
  if (usable.length === 0) return buffer;

  const ctx = new OfflineAudioContext(
    buffer.numberOfChannels,
    buffer.length,
    buffer.sampleRate,
  );
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  let node: AudioNode = source;
  for (const freq of usable) {
    const filter = ctx.createBiquadFilter();
    filter.type = "notch";
    filter.frequency.value = freq;
    filter.Q.value = 35;
    node.connect(filter);
    node = filter;
  }
  node.connect(ctx.destination);
  source.start();

  return await ctx.startRendering();
}

export function computePeaks(buffer: AudioBuffer, buckets = 1400): Float32Array {
  const peaks = new Float32Array(buckets);
  const length = buffer.length;
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  const step = length / buckets;
  for (let b = 0; b < buckets; b++) {
    const start = Math.floor(b * step);
    const end = Math.min(length, Math.max(start + 1, Math.floor((b + 1) * step)));
    let max = 0;
    for (let i = start; i < end; i++) {
      for (let c = 0; c < channels.length; c++) {
        const a = Math.abs(channels[c][i]);
        if (a > max) max = a;
      }
    }
    peaks[b] = max;
  }
  return peaks;
}

export function extractChannels(buffer: AudioBuffer): Float32Array[] {
  const channels: Float32Array[] = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    channels.push(new Float32Array(buffer.getChannelData(c)));
  }
  return channels;
}

export function createProcessorWorker(): Worker {
  return new Worker(new URL("./processor.worker.ts", import.meta.url), { type: "module" });
}
