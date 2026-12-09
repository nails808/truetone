import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Dropzone } from "./components/Dropzone";
import { ProgressMeter } from "./components/ProgressMeter";
import { SettingsPanel } from "./components/SettingsPanel";
import { Waveform } from "./components/Waveform";
import { DEFAULT_NOTCH_FREQS, getPreset, PRESETS } from "./audio/presets";
import type { ProcessOptions } from "./audio/processor";
import { useProcessor } from "./hooks/useProcessor";
import type { Settings } from "./types";

type Page = "home" | "upload" | "preset" | "processing" | "success";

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

const ROUTES: Record<Page, string> = {
  home: "/",
  upload: "/upload",
  preset: "/preset",
  processing: "/processing",
  success: "/success",
};

const PAGE_TITLES: Record<Page, string> = {
  home: "AI Music Watermark Remover | TRUETONE",
  upload: "Upload AI Music | TRUETONE",
  preset: "Choose Audio Cleanup Preset | TRUETONE",
  processing: "Cleaning AI Music | TRUETONE",
  success: "Download Cleaned AI Music | TRUETONE",
};

function pageForPath(path: string): Page {
  return (Object.entries(ROUTES).find(([, route]) => path === route)?.[0] as Page) ?? "home";
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<Settings>(() => settingsFromPreset("default"));
  const [page, setPage] = useState<Page>(() => pageForPath(window.location.pathname));
  const [advanced, setAdvanced] = useState(false);
  const { state, run, reset, cancel } = useProcessor();
  const busy = state.status === "working";
  const meta = state.meta;
  const result = state.result;

  useEffect(() => {
    const onPopState = () => setPage(pageForPath(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    document.title = PAGE_TITLES[page];
  }, [page]);

  useEffect(() => {
    if (state.status === "done") {
      setPage("success");
      window.history.replaceState({}, "", ROUTES.success);
    }
  }, [state.status]);

  const navigate = (next: Page, replace = false) => {
    setPage(next);
    const method = replace ? "replaceState" : "pushState";
    window.history[method]({}, "", ROUTES[next]);
  };

  const handleFile = useCallback(
    (next: File) => {
      setFile(next);
      reset();
    },
    [reset],
  );

  const startAgain = () => {
    setFile(null);
    reset();
    setAdvanced(false);
    navigate("upload");
  };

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

  const process = () => {
    if (!file || busy) return;
    navigate("processing");
    void run(file, toOptions(settings), 16, DEFAULT_NOTCH_FREQS);
  };

  const backFromProcessing = () => {
    if (busy) cancel();
    navigate("preset");
  };

  return (
    <div className="site">
      <header className="masthead">
        <button className="brand" type="button" onClick={() => navigate("home")} aria-label="TRUETONE home">
          <BrandMark />
          <span className="brand__name">TRUETONE</span>
        </button>
        <div className="masthead__meta">
          <span>AI music cleanup</span>
          <span className="sep" aria-hidden />
          <span>Runs on your device</span>
        </div>
      </header>

      <AdSlot position="top" label="AdSense banner placement" />

      {page === "home" && (
        <>
          <section className="hero hero--home">
            <div>
              <p className="eyebrow">Made for AI-generated music</p>
              <h1>AI Music Watermark Remover</h1>
            </div>
            <div className="hero__copy">
              <p className="lede">
                Remove common watermarks and audio artifacts from AI-generated songs.
                Process music privately in your browser. Export a 16-bit WAV.
              </p>
              <button className="btn btn--primary" onClick={() => navigate("upload")} type="button">
                Get started <span aria-hidden>→</span>
              </button>
            </div>
          </section>

          <section className="intro-grid">
            <article className="material-card intro-card">
              <span className="card-icon" aria-hidden>✳</span>
              <h2>Clean AI-generated songs</h2>
              <p>Works with downloaded audio from popular AI music generators:</p>
              <ul className="service-list">
                <li>Suno</li>
                <li>Udio</li>
                <li>Stable Audio</li>
                <li>AIVA</li>
                <li>Boomy</li>
              </ul>
              <p className="fineprint">
                Examples only. TRUETONE is not affiliated with these services.
              </p>
            </article>
            <article className="material-card intro-card intro-card--accent">
              <span className="card-icon" aria-hidden>◉</span>
              <h2>Private audio cleanup</h2>
              <p>Your song stays on your device. No upload. Download a 16-bit WAV at the original sample rate.</p>
              <div className="feature-list">
                <span>01 <b>Upload a song</b></span>
                <span>02 <b>Choose a genre preset</b></span>
                <span>03 <b>Download clean WAV</b></span>
              </div>
            </article>
          </section>
          <section className="material-card faq-card" aria-labelledby="faq-heading">
            <h2 id="faq-heading">AI music cleanup FAQ</h2>
            <div className="faq-item">
              <h3>What does TRUETONE remove?</h3>
              <p>It targets common high-frequency watermark-like tones and audio artifacts. Results vary by song.</p>
            </div>
            <div className="faq-item">
              <h3>Is my music uploaded?</h3>
              <p>No. Your song is processed locally in your browser.</p>
            </div>
            <div className="faq-item">
              <h3>What format is the cleaned song?</h3>
              <p>Download a 16-bit PCM WAV at the original sample rate.</p>
            </div>
          </section>
        </>
      )}

      {page === "upload" && (
        <StepPage number="01" title="Upload AI music" subtitle="Choose an audio file to clean.">
          <div className="material-card step-card">
            <Dropzone file={file} disabled={busy} onFile={handleFile} />
            {file && (
              <div className="filemeta filemeta--selected">
                <span className="filemeta__name" title={file.name}>{file.name}</span>
                <span>{formatBytes(file.size)}</span>
                {meta && <span>{formatDuration(meta.duration)} · {(meta.sampleRate / 1000).toFixed(1)} kHz</span>}
              </div>
            )}
            <p className="privacy-note"><LockMark /> Processed on your device. Never uploaded.</p>
            <div className="step-actions">
              <button className="btn btn--text" type="button" onClick={() => navigate("home")}>Back</button>
              <button className="btn btn--primary" type="button" disabled={!file} onClick={() => navigate("preset")}>
                Choose a preset <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </StepPage>
      )}

      {page === "preset" && (
        <StepPage number="02" title="Choose a genre preset" subtitle="Select a preset or adjust advanced cleanup settings.">
          <div className="preset-grid" role="radiogroup" aria-label="Genre presets">
            {PRESETS.map((preset) => (
              <button
                className={`material-card preset-card${settings.genre === preset.id ? " is-selected" : ""}`}
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={settings.genre === preset.id}
                onClick={() => applyPreset(preset.id)}
              >
                <span className="preset-card__radio" aria-hidden />
                <strong>{preset.label}</strong>
                <span>{preset.notes}</span>
              </button>
            ))}
          </div>

          <section className="material-card advanced-card">
            <button
              className="advanced-toggle"
              type="button"
              aria-expanded={advanced}
              onClick={() => setAdvanced((open) => !open)}
            >
              <span><b>Advanced settings</b><small>Manually adjust watermark and artifact removal.</small></span>
              <span className={`chevron${advanced ? " is-open" : ""}`} aria-hidden>⌄</span>
            </button>
            {advanced && (
              <div className="advanced-controls">
                <SettingsPanel
                  settings={settings}
                  disabled={busy}
                  onChange={update}
                  onPreset={applyPreset}
                />
              </div>
            )}
          </section>

          <div className="step-actions">
            <button className="btn btn--text" type="button" onClick={() => navigate("upload")}>Back</button>
            <button className="btn btn--primary" type="button" onClick={process}>
              Remove watermarks <span aria-hidden>→</span>
            </button>
          </div>
        </StepPage>
      )}

      {page === "processing" && (
        <StepPage
          number="03"
          title="Removing watermarks and artifacts"
          subtitle={file ? `${file.name}${meta ? ` · ${formatDuration(meta.duration)}` : ""}` : "Processing audio in your browser."}
        >
          <section className="material-card process-panel" aria-label="Audio processing progress">
            <Waveform peaks={meta?.peaks ?? null} progress={state.progress} active={busy} />
            <ProgressMeter progress={state.progress} stage={state.stage} message={state.message} status={state.status} />
            {state.status === "error" && <p className="alert" role="alert">{state.error}</p>}

            <section className="reward-placeholder" aria-label="Optional creator support video placement">
              <span className="reward-placeholder__tag">SUPPORT THE CREATOR</span>
              <strong>Support the creator</strong>
              <p>
                An optional creator-support video may appear here. This is only a placeholder.
              </p>
              <span className="reward-placeholder__note">
                You never have to watch a video to process or download your song.
              </span>
            </section>

            {busy ? (
              <button className="btn btn--text cancel-btn" type="button" onClick={backFromProcessing}>Cancel and go back</button>
            ) : state.status === "error" ? (
              <button className="btn btn--primary" type="button" onClick={() => navigate("preset")}>Back to presets</button>
            ) : null}
          </section>
        </StepPage>
      )}

      {page === "success" && (
        <StepPage number="04" title="Clean WAV ready" subtitle="Watermark and artifact cleanup is complete.">
          <section className="material-card success-card">
            <span className="success-mark" aria-hidden>✓</span>
            <p className="success-card__intro">Your cleaned AI-generated song is ready to download.</p>
            {result && <p className="success-card__file">{result.name} · {formatBytes(result.size)} · {(result.ms / 1000).toFixed(1)} sec</p>}
            {result && (
              <a className="btn btn--primary" href={result.url} download={result.name}>
                Download 16-bit WAV <span aria-hidden>↓</span>
              </a>
            )}
            <button className="btn btn--outlined" type="button" onClick={startAgain}>
              Clean another song
            </button>
            <p className="fineprint">Choose another preset to process a new song.</p>
          </section>
        </StepPage>
      )}

      <footer className="footer">
        <div><BrandMark /><span className="brand__name">TRUETONE</span></div>
        <p>AI-generated music cleanup that runs in your browser.</p>
        <p className="footer__fine">Use only on audio you have permission to process. TRUETONE is not affiliated with the music-generation services listed above.</p>
      </footer>

      <AdSlot position="bottom" label="Monetag banner placement" />
    </div>
  );
}

function StepPage({ number, title, subtitle, children }: {
  number: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="step-page">
      <p className="eyebrow">STEP {number} / TRUETONE</p>
      <h1>{title}</h1>
      <p className="step-subtitle">{subtitle}</p>
      {children}
    </main>
  );
}

function AdSlot({ position, label }: { position: "top" | "bottom"; label: string }) {
  if (position === "top") return <AdSenseBanner />;
  return <aside className="ad-slot ad-slot--bottom" aria-label={label}><span>{label}</span><span className="ad-slot__size">Responsive banner</span></aside>;
}

function AdSenseBanner() {
  useEffect(() => {
    const adsWindow = window as Window & { adsbygoogle?: unknown[] };
    adsWindow.adsbygoogle = adsWindow.adsbygoogle || [];
    adsWindow.adsbygoogle.push({});
  }, []);
  return (
    <aside className="ad-slot ad-slot--top" aria-label="Advertisement">
      <ins className="adsbygoogle" style={{ display: "block" }} data-ad-client="ca-pub-3076317042249923" data-ad-slot="7064928067" data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}

function LockMark() {
  return <svg width="14" height="15" viewBox="0 0 13 14" fill="none" aria-hidden="true"><rect x="1.5" y="6" width="10" height="7" stroke="currentColor" /><path d="M4 6V4a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" /></svg>;
}

function BrandMark() {
  return (
    <svg className="brand__mark" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#6750a4" />
      <g fill="#fff"><rect x="9" y="27" width="4" height="10" /><rect x="17" y="19" width="4" height="26" /><rect x="25" y="11" width="4" height="42" /><rect x="33" y="23" width="4" height="18" /><rect x="41" y="15" width="4" height="34" /><rect x="49" y="29" width="4" height="6" /></g>
    </svg>
  );
}
