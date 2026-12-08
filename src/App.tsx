import { useCallback, useEffect, useState } from "react";
import { Dropzone } from "./components/Dropzone";
import { ProgressMeter } from "./components/ProgressMeter";
import { SettingsPanel } from "./components/SettingsPanel";
import { Waveform } from "./components/Waveform";
import { DEFAULT_NOTCH_FREQS, getPreset } from "./audio/presets";
import type { ProcessOptions } from "./audio/processor";
import { useProcessor } from "./hooks/useProcessor";
import type { Settings } from "./types";

function settingsFromPreset(id: string): Settings {
  const preset = getPreset(id);
  return {
    genre: preset.id,
    watermarkLow: preset.watermarkLow,
    watermarkHigh: preset.watermarkHigh,
    reductionDb: preset.reductionDb,
    propDecrease: preset.propDecrease,
    strength: preset.humaniseStrength,
    cents: preset.humaniseCents,
    jitterMs: preset.humaniseJitterMs,
    humanise: true,
    bitDepth: 16,
  };
}

function toOptions(settings: Settings): ProcessOptions {
  return {
    watermarkLow: settings.watermarkLow,
    watermarkHigh: settings.watermarkHigh,
    reductionDb: settings.reductionDb,
    propDecrease: settings.propDecrease,
    humanise: settings.humanise,
    humaniseStrength: settings.strength,
    humaniseCents: settings.cents,
    humaniseJitterMs: settings.jitterMs,
  };
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<Settings>(() => settingsFromPreset("default"));
  const [page, setPage] = useState<"home" | "processing">("home");
  const { state, run, reset, cancel } = useProcessor();
  const busy = state.status === "working";
  const meta = state.meta;
  const result = state.result;

  useEffect(() => {
    const onPopState = () => setPage(window.location.pathname === "/processing" ? "processing" : "home");
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = (next: "home" | "processing") => {
    setPage(next);
    const path = next === "processing" ? "/processing" : "/";
    if (window.location.pathname !== path) window.history.pushState({}, "", path);
  };

  const handleFile = useCallback((next: File) => {
    setFile(next);
    reset();
  }, [reset]);

  const update = useCallback(function applySetting<K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  const applyPreset = useCallback((id: string) => {
    setSettings((current) => ({
      ...settingsFromPreset(id),
      humanise: current.humanise,
    }));
  }, []);

  const start = useCallback(() => {
    if (!file || busy) return;
    navigate("processing");
    void run(file, toOptions(settings), 16, DEFAULT_NOTCH_FREQS);
  }, [file, busy, run, settings]);

  const goHome = () => {
    if (busy) cancel();
    navigate("home");
  };

  return (
    <div className="site">
      <header className="masthead">
        <div className="brand">
          <BrandMark />
          <span className="brand__name">TRUETONE</span>
        </div>
        <div className="masthead__meta">
          <span>Audio, refined</span>
          <span className="sep" aria-hidden />
          <span>Nothing uploaded</span>
        </div>
      </header>

      <AdSlot position="top" label="AdSense banner placement" />

      {page === "home" ? (
        <>
          <section className="hero">
            <div>
              <p className="eyebrow">A quieter kind of cleanup</p>
              <h1>
                Make room for
                <br />
                <em>the real thing.</em>
              </h1>
            </div>
            <p className="lede">
              Clean high-frequency artifacts and soften background noise, right here in your
              browser. Your audio stays yours.
            </p>
          </section>

          <main className="workbench">
            <section className="panel panel--source" aria-label="Choose audio">
              <div className="panel__head">
                <span className="idx">01</span>
                <h2>Your audio</h2>
                <span className="panel__aside">{meta ? formatDuration(meta.duration) : "LOCAL"}</span>
              </div>
              <Dropzone file={file} disabled={busy} onFile={handleFile} />
              {file && (
                <div className="filemeta">
                  <span className="filemeta__name" title={file.name}>{file.name}</span>
                  <span>{formatBytes(file.size)}</span>
                  {meta && (
                    <>
                      <span>{meta.channels === 1 ? "Mono" : meta.channels === 2 ? "Stereo" : `${meta.channels} ch`}</span>
                      <span>{(meta.sampleRate / 1000).toFixed(1)} kHz</span>
                      <span>{formatDuration(meta.duration)}</span>
                    </>
                  )}
                </div>
              )}
              <p className="privacy-note">
                <LockMark /> Your file is processed on this device. It is never uploaded.
              </p>
            </section>

            <aside className="panel panel--settings" aria-label="Audio settings">
              <div className="panel__head">
                <span className="idx">02</span>
                <h2>Shape the sound</h2>
                <span className="panel__aside">{getPreset(settings.genre).label}</span>
              </div>
              <SettingsPanel
                settings={settings}
                disabled={busy}
                onChange={update}
                onPreset={applyPreset}
              />
            </aside>

            <div className="start-row">
              <button className="btn btn--primary" type="button" onClick={start} disabled={!file || busy}>
                {file ? "Process audio" : "Choose audio first"}
                <span aria-hidden>↗</span>
              </button>
              <span className="start-row__note">16-bit WAV · same sample rate · free</span>
            </div>
          </main>
        </>
      ) : (
        <>
          <section className="processing-head">
            <button className="back-link" type="button" onClick={goHome}>← Back to settings</button>
            <p className="eyebrow">TRUETONE / PROCESSING</p>
            <h1>{state.status === "done" ? "Your track is ready." : "Giving it a clean listen."}</h1>
            <p className="lede">{file?.name ?? "Your audio"} · processed locally in your browser</p>
          </section>

          <main className="process-layout">
            <section className="panel process-panel" aria-label="Audio processing progress">
              <div className="panel__head">
                <span className="idx">03</span>
                <h2>In the studio</h2>
                <span className="panel__aside">{formatDuration(meta?.duration ?? 0)}</span>
              </div>
              <Waveform peaks={meta?.peaks ?? null} progress={state.progress} active={busy} />
              <ProgressMeter
                progress={state.progress}
                stage={state.stage}
                message={state.message}
                status={state.status}
              />
              {state.status === "error" && <p className="alert" role="alert">{state.error}</p>}

              <section className="reward-placeholder" aria-label="Optional video placement">
                <span className="reward-placeholder__tag">OPTIONAL PLACEMENT</span>
                <strong>A little listening break</strong>
                <p>Rewarded video placement goes here. It is a placeholder and does not play.</p>
                <span className="reward-placeholder__note">No video required — your track processes either way.</span>
              </section>

              {state.status === "done" && result ? (
                <div className="result-actions">
                  <a className="btn btn--primary" href={result.url} download={result.name}>
                    Download 16-bit WAV <span aria-hidden>↓</span>
                  </a>
                  <span className="actions__meta">{result.name} · {formatBytes(result.size)} · {(result.ms / 1000).toFixed(1)}s</span>
                  <button className="btn btn--ghost" type="button" onClick={goHome}>Process another track</button>
                </div>
              ) : busy ? (
                <button className="btn btn--ghost cancel-btn" type="button" onClick={cancel}>Cancel processing</button>
              ) : (
                <button className="btn btn--primary" type="button" onClick={() => navigate("home")}>Back to audio</button>
              )}
            </section>
          </main>
        </>
      )}

      <footer className="footer">
        <div>
          <BrandMark />
          <span className="brand__name">TRUETONE</span>
        </div>
        <p>Runs in your browser. No account, no upload, no cloud processing.</p>
        <p className="footer__fine">
          Best-effort audio cleanup. Use only on audio you have the rights to process.
        </p>
      </footer>

      <AdSlot position="bottom" label="Monetag banner placement" />
    </div>
  );
}

function AdSlot({ position, label }: { position: "top" | "bottom"; label: string }) {
  if (position === "top") {
    return <AdSenseBanner />;
  }
  return (
    <aside className={`ad-slot ad-slot--${position}`} aria-label={label}>
      <span>{label}</span>
      <span className="ad-slot__size">Responsive banner</span>
    </aside>
  );
}

function AdSenseBanner() {
  useEffect(() => {
    const adsWindow = window as Window & { adsbygoogle?: unknown[] };
    adsWindow.adsbygoogle = adsWindow.adsbygoogle || [];
    adsWindow.adsbygoogle.push({});
  }, []);

  return (
    <aside className="ad-slot ad-slot--top" aria-label="Advertisement">
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-3076317042249923"
        data-ad-slot="7064928067"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}

function LockMark() {
  return (
    <svg width="13" height="14" viewBox="0 0 13 14" fill="none" aria-hidden="true">
      <rect x="1.5" y="6" width="10" height="7" stroke="currentColor" />
      <path d="M4 6V4a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" fill="#0d0d0b" />
      <g fill="#ff5b23">
        <rect x="9" y="27" width="4" height="10" />
        <rect x="17" y="19" width="4" height="26" />
        <rect x="25" y="11" width="4" height="42" />
        <rect x="33" y="23" width="4" height="18" />
        <rect x="41" y="15" width="4" height="34" />
        <rect x="49" y="29" width="4" height="6" />
      </g>
    </svg>
  );
}
