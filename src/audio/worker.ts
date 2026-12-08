import { processAudio, type ProcessOptions } from "./processor";
import { encodeWav } from "./wav";

interface WorkerRequest {
  channels: Float32Array[];
  sampleRate: number;
  options: ProcessOptions;
  bitDepth: 16 | 24;
}

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

ctx.onmessage = (event) => {
  const { channels, sampleRate, options, bitDepth } = event.data;
  try {
    const started = performance.now();

    const processed = processAudio(channels, sampleRate, options, (progress) => {
      ctx.postMessage({ type: "progress", progress });
    });

    ctx.postMessage({ type: "progress", progress: 0.96 });
    const wav = encodeWav(processed, sampleRate, bitDepth);
    ctx.postMessage({ type: "progress", progress: 1 });
    ctx.postMessage({ type: "done", wav, ms: performance.now() - started }, [wav]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.postMessage({ type: "error", message });
  }
};
