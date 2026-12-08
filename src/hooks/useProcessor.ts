import { useCallback, useRef, useState } from "react";
import {
  applyNotches,
  computePeaks,
  createProcessorWorker,
  decodeAudioFile,
  extractChannels,
  type PipelineMeta,
} from "../audio/pipeline";
import type { ProcessOptions } from "../audio/processor";

export type Status = "idle" | "working" | "done" | "error";

export interface ResultInfo {
  url: string;
  name: string;
  size: number;
  ms: number;
}

export interface ProcessorState {
  status: Status;
  progress: number;
  stage: string;
  message: string;
  error: string | null;
  result: ResultInfo | null;
  meta: PipelineMeta | null;
}

const INITIAL: ProcessorState = {
  status: "idle",
  progress: 0,
  stage: "READY",
  message: "Choose an AI-generated song to check for watermark-like tones and artifacts.",
  error: null,
  result: null,
  meta: null,
};

function describe(progress: number): { stage: string; message: string } {
  if (progress < 0.18) {
    return { stage: "READ", message: "Opening your song and checking its audio format." };
  }
  if (progress < 0.32) {
    return { stage: "ANALYSE", message: "Checking the song for high-frequency watermark traces." };
  }
  if (progress < 0.46) {
    return {
      stage: "ANALYSE",
      message: "Looking for narrow tones that may be watermark artifacts.",
    };
  }
  if (progress < 0.58) {
    return { stage: "CLEAN", message: "Reducing watermark-like tones while keeping the music." };
  }
  if (progress < 0.7) {
    return { stage: "CLEAN", message: "Taming leftover noise and rough audio edges." };
  }
  if (progress < 0.9) {
    return {
      stage: "SHAPE",
      message: "Applying your optional texture-variation setting.",
    };
  }
  return { stage: "WRITE", message: "Saving the cleaned song as a 16-bit WAV file." };
}

function outputName(input: string, bitDepth: number): string {
  const base = input.replace(/\.[^.]+$/, "");
  return `${base}-clean-${bitDepth}bit.wav`;
}

export function useProcessor() {
  const [state, setState] = useState<ProcessorState>(INITIAL);
  const workerRef = useRef<Worker | null>(null);
  const urlRef = useRef<string | null>(null);

  const teardown = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  const revoke = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    teardown();
    revoke();
    setState(INITIAL);
  }, [teardown, revoke]);

  const cancel = useCallback(() => {
    teardown();
    setState((s) => ({
      ...s,
      status: "idle",
      progress: 0,
      stage: "READY",
      message: "Cancelled. Drop a track to begin again.",
      error: null,
    }));
  }, [teardown]);

  const run = useCallback(
    async (file: File, options: ProcessOptions, bitDepth: 16 | 24, notchFreqs: number[]) => {
      teardown();
      revoke();
      setState({
        ...INITIAL,
        status: "working",
        progress: 0.03,
        stage: "READ",
        message: "Opening the file and reading the sound inside.",
      });

      try {
        const buffer = await decodeAudioFile(file);
        const peaks = computePeaks(buffer);
        const meta: PipelineMeta = {
          name: file.name,
          duration: buffer.duration,
          sampleRate: buffer.sampleRate,
          channels: buffer.numberOfChannels,
          peaks,
        };
        setState((s) => ({
          ...s,
          meta,
          progress: 0.1,
          stage: "READ",
          message: "Removing steady high-pitched hums.",
        }));

        const notched = await applyNotches(buffer, notchFreqs);
        const channels = extractChannels(notched);
        setState((s) => ({ ...s, progress: 0.18, ...describe(0.18) }));

        const worker = createProcessorWorker();
        workerRef.current = worker;

        const done = new Promise<{ wav: ArrayBuffer; ms: number }>((resolve, reject) => {
          worker.onmessage = (event: MessageEvent) => {
            const data = event.data as
              | { type: "progress"; progress: number }
              | { type: "done"; wav: ArrayBuffer; ms: number }
              | { type: "error"; message: string };
            if (data.type === "progress") {
              const global = 0.18 + data.progress * 0.78;
              const info = describe(global);
              setState((s) => ({
                ...s,
                progress: global,
                stage: info.stage,
                message: info.message,
              }));
            } else if (data.type === "done") {
              resolve({ wav: data.wav, ms: data.ms });
            } else {
              reject(new Error(data.message));
            }
          };
          worker.onerror = (event) =>
            reject(new Error(event.message || "The audio worker crashed."));
        });

        const transfers = channels.map((c) => c.buffer) as Transferable[];
        worker.postMessage(
          { channels, sampleRate: notched.sampleRate, options, bitDepth },
          transfers,
        );

        const { wav, ms } = await done;
        teardown();

        const blob = new Blob([wav], { type: "audio/wav" });
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        const name = outputName(file.name, bitDepth);
        setState((s) => ({
          ...s,
          status: "done",
          progress: 1,
          stage: "WRITE",
          message: "All done — your cleaner track is ready.",
          result: { url, name, size: blob.size, ms },
        }));
      } catch (error) {
        teardown();
        const message = error instanceof Error ? error.message : String(error);
        setState((s) => ({
          ...s,
          status: "error",
          error: message,
          message: "Something went wrong while cleaning the track.",
          stage: "ERROR",
        }));
      }
    },
    [revoke, teardown],
  );

  return { state, run, reset, cancel };
}
