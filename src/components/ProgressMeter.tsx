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

  return (
    <div className={`progress progress--${status}`}>
      <div className="progress__top">
        <span className="progress__stage">{stage}</span>
        <span className="progress__pct">
          {String(pct).padStart(2, "0")}
          <i>%</i>
        </span>
      </div>

      <md-linear-progress
        class="material-progress"
        value={status === "working" ? Math.max(0.02, progress) : progress}
        max={1}
        aria-label="Processing progress"
      />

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
