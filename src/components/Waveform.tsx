import { useEffect, useRef } from "react";

interface Props {
  peaks: Float32Array | null;
  progress: number;
  active: boolean;
}

export function Waveform({ peaks, progress, active }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef<() => void>(() => {});
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, parent.clientWidth);
      const height = 148;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(242,237,227,0.10)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2 + 0.5);
      ctx.lineTo(width, height / 2 + 0.5);
      ctx.stroke();

      if (!peaks || peaks.length === 0) {
        ctx.fillStyle = "rgba(138,133,122,0.55)";
        ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.fillText("NO SIGNAL", 14, height / 2 - 12);
        return;
      }

      const mid = height / 2;
      const amp = height * 0.42;
      const cols = Math.min(peaks.length, Math.floor(width));
      const barWidth = width / cols;
      const progressX = width * Math.min(1, Math.max(0, progressRef.current));

      for (let i = 0; i < cols; i++) {
        const v = peaks[Math.floor((i / cols) * peaks.length)];
        const h = Math.max(1, v * amp);
        const x = i * barWidth;
        const reached = x <= progressX;
        const lit = reached && (active || progressRef.current >= 1);
        ctx.fillStyle = lit ? "rgba(255,91,35,0.95)" : "rgba(242,237,227,0.26)";
        ctx.fillRect(x, mid - h, Math.max(1, barWidth - 0.5), h * 2);
      }

      if (active && progressRef.current > 0 && progressRef.current < 1) {
        ctx.strokeStyle = "rgba(255,91,35,0.9)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(progressX + 0.5, 0);
        ctx.lineTo(progressX + 0.5, height);
        ctx.stroke();
      }
    };

    drawRef.current = draw;
    draw();

    const observer = new ResizeObserver(draw);
    observer.observe(parent);
    return () => observer.disconnect();
  }, [peaks, active]);

  useEffect(() => {
    drawRef.current();
  }, [progress]);

  return (
    <div className="wave">
      <canvas ref={canvasRef} role="img" aria-label="Waveform of the loaded audio" />
    </div>
  );
}
