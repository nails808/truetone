import type { Status } from "../hooks/useProcessor";

interface Props {
  progress: number;
  stage: string;
  message: string;
  status: Status;
}

const STAGES = [
  { key: "READ", label: "Read", at: 0 },
  { key: "ANALYSE", label: "Analyse", at: 0.18 },
  { key: "CLEAN", label: "Clean", at: 0.46 },
  { key: "SHAPE", label: "Shape", at: 0.7 },
  { key: "WRITE", label: "Write", at: 0.9 },
];

export function ProgressMeter({ progress, stage, message, status }: Props) {
  const pct = Math.round(progress * 100);

  let activeIndex = 0;
  for (let i = 0; i < STAGES.length; i++) {
    if (progress >= STAGES[i].at) activeIndex = i;
  }

  const fill = status === "working" ? Math.max(2, progress * 100) : progress * 100;

  return (
    <div className={`progress progress--${status}`}>
      <div className="progress__top">
        <span className="progress__stage">{stage}</span>
        <span className="progress__pct">
          {String(pct).padStart(2, "0")}
          <i>%</i>
        </span>
      </div>

      <div
        className="bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Processing progress"
      >
        <div className="bar__fill" style={{ width: `${fill}%` }} />
        <div className="bar__ticks" aria-hidden />
      </div>

      <p className="progress__msg" aria-live="polite">
        {message}
      </p>

      <ol className="pips" aria-label="Processing stages">
        {STAGES.map((s, i) => {
          const state =
            status === "done"
              ? "done"
              : i < activeIndex
                ? "done"
                : i === activeIndex && status === "working"
                  ? "active"
                  : "pending";
          return (
            <li key={s.key} className={`pip pip--${state}`}>
              <span className="pip__dot" aria-hidden />
              <span className="pip__label">{s.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
