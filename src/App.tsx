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

type Page = "home" | "upload" | "preset" | "processing" | "success" | "faq" | "privacy";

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
  faq: "/faq",
  privacy: "/privacy",
};

const PAGE_META: Record<Page, { title: string; description: string }> = {
  home: {
    title: "AI Music Watermark Remover | TRUETONE",
    description: "Remove common watermarks and audio artifacts from AI-generated music. Process songs in your browser and export clean 16-bit WAV files.",
  },
  upload: {
    title: "Upload AI Music | TRUETONE",
    description: "Choose an AI-generated song to clean locally with TRUETONE.",
  },
  preset: {
    title: "AI Music Cleanup Presets | TRUETONE",
    description: "Choose a genre preset to target common watermarks and artifacts in AI-generated music.",
  },
  processing: {
    title: "Processing AI Music | TRUETONE",
    description: "TRUETONE processes your selected song locally in your browser.",
  },
  success: {
    title: "Download Cleaned AI Music | TRUETONE",
    description: "Download your cleaned AI-generated song as a 16-bit WAV file.",
  },
  faq: {
    title: "AI Music Watermark Removal FAQ | TRUETONE",
    description: "Answers about AI music watermark and artifact removal, supported generators, privacy, and WAV downloads.",
  },
  privacy: {
    title: "Privacy & Local Audio Processing | TRUETONE",
    description: "Learn how TRUETONE processes audio locally and handles your files and advertising data.",
  },
};

function pageForPath(path: string): Page {
  return (Object.entries(ROUTES).find(([, route]) => path === route)?.[0] as Page) ?? "home";
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [settings, setSettings] = useState<Settings>(() => settingsFromPreset("default"));
  const [page, setPage] = useState<Page>(() => pageForPath(window.location.pathname));
  const [advanced, setAdvanced] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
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
    const meta = PAGE_META[page];
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute("content", meta.description);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", meta.title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", meta.description);
    const canonicalUrl = `https://truetone.au${ROUTES[page] === "/" ? "/" : ROUTES[page]}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", canonicalUrl);
    document.querySelector('meta[property="og:url"]')?.setAttribute("content", canonicalUrl);
  }, [page]);

  useEffect(() => {
    if (state.status === "done") {
      setPage("success");
      window.history.replaceState({}, "", ROUTES.success);
    }
  }, [state.status]);

  const navigate = (next: Page, replace = false) => {
    setPage(next);
    setMenuOpen(false);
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
        <md-text-button class="brand" type="button" onClick={() => navigate("home")} aria-label="TRUETONE home">
          <BrandMark />
          <span className="brand__name">TRUETONE</span>
        </md-text-button>
        <div className="masthead__meta">
          <span>AI music cleanup</span>
          <span className="sep" aria-hidden />
          <span>Runs on your device</span>
        </div>
        <md-icon-button
          class="menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          toggle
          selected={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          )}
        </md-icon-button>
      </header>

      {menuOpen && (
        <nav className="site-nav" id="site-navigation" aria-label="Main navigation">
          <md-text-button type="button" onClick={() => navigate("home")}>Home</md-text-button>
          <md-text-button type="button" onClick={() => navigate("faq")}>FAQ</md-text-button>
          <md-text-button type="button" onClick={() => navigate("privacy")}>Privacy &amp; processing</md-text-button>
          <md-filled-button class="site-nav__cta" type="button" onClick={() => navigate("upload")}>Start cleaning</md-filled-button>
        </nav>
      )}

      {page === "home" && (
        <>
          <section className="hero hero--home">
            <div>
              <p className="eyebrow">Made for AI-generated music</p>
              <h1 className="md-typescale-display-medium">AI Music Watermark Remover</h1>
            </div>
            <div className="hero__copy">
              <p className="lede">
                Remove common watermarks and audio artifacts from AI-generated songs.
                Process music privately in your browser. Export a 16-bit WAV.
              </p>
            </div>
          </section>
          <div className="hero-cta">
            <md-filled-button class="btn btn--primary" onClick={() => navigate("upload")} type="button">
              Get started <span aria-hidden>→</span>
            </md-filled-button>
          </div>

          <section className="intro-grid">
            <article className="material-card intro-card">
              <span className="card-icon" aria-hidden>✳</span>
              <h2 className="md-typescale-title-large">Clean AI-generated songs</h2>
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
          </section>
        </>
      )}

      {page === "faq" && (
        <ContentPage eyebrow="HELP" title="AI music cleanup FAQ" intro="Quick answers about watermark and artifact removal.">
          <article className="content-card">
            <h2>What does TRUETONE remove?</h2>
            <p>It targets common high-frequency watermark-like tones and audio artifacts. Results vary by song.</p>
          </article>
          <article className="content-card">
            <h2>Does TRUETONE upload my audio?</h2>
            <p>No. Your selected song is processed in your browser and is not sent to TRUETONE servers.</p>
          </article>
          <article className="content-card">
            <h2>What file do I get?</h2>
            <p>A 16-bit PCM WAV at the original sample rate.</p>
          </article>
          <article className="content-card">
            <h2>Which AI music tools can I use?</h2>
            <p>Use downloaded audio from Suno, Udio, Stable Audio, AIVA, Boomy, and other music generators. TRUETONE is not affiliated with those services.</p>
          </article>
        </ContentPage>
      )}

      {page === "privacy" && (
        <ContentPage eyebrow="PRIVACY" title="Your audio stays yours" intro="TRUETONE processes audio locally in your web browser.">
          <article className="content-card">
            <h2>Local audio processing</h2>
            <p>Your selected audio is decoded and cleaned on your device. TRUETONE does not upload your source audio to its servers.</p>
          </article>
          <article className="content-card">
            <h2>Files and downloads</h2>
            <p>The cleaned WAV is held in browser memory until you download it or leave the page. TRUETONE does not keep a server-side copy.</p>
          </article>
          <article className="content-card">
            <h2>Advertising</h2>
            <p>Third-party advertising providers may load scripts and use cookies or similar technologies under their own privacy policies. The audio file itself is processed locally.</p>
          </article>
        </ContentPage>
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
              <md-text-button class="btn btn--text" type="button" onClick={() => navigate("home")}>Back</md-text-button>
              <md-filled-button class="btn btn--primary" type="button" disabled={!file} onClick={() => navigate("preset")}>
                Choose a preset <span aria-hidden>→</span>
              </md-filled-button>
            </div>
          </div>
        </StepPage>
      )}

      {page === "preset" && (
        <StepPage number="02" title="Choose a genre preset" subtitle="Select a preset or adjust advanced cleanup settings.">
          <div className="preset-grid" role="radiogroup" aria-label="Genre presets">
            {PRESETS.map((preset) => (
              <label
                className={`material-card preset-card${settings.genre === preset.id ? " is-selected" : ""}`}
                key={preset.id}
              >
                <md-radio
                  class="preset-card__radio"
                  name="genre-preset"
                  value={preset.id}
                  checked={settings.genre === preset.id}
                  aria-label={preset.label}
                  onChange={() => applyPreset(preset.id)}
                />
                <span className="preset-card__content">
                  <strong>{preset.label}</strong>
                  <span>{preset.notes}</span>
                </span>
              </label>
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
            <md-text-button class="btn btn--text" type="button" onClick={() => navigate("upload")}>Back</md-text-button>
            <md-filled-button class="btn btn--primary" type="button" onClick={process}>
              Remove watermarks <span aria-hidden>→</span>
            </md-filled-button>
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
              <md-text-button class="btn btn--text cancel-btn" type="button" onClick={backFromProcessing}>Cancel and go back</md-text-button>
            ) : state.status === "error" ? (
              <md-filled-button class="btn btn--primary" type="button" onClick={() => navigate("preset")}>Back to presets</md-filled-button>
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
              <md-filled-button class="btn btn--primary" href={result.url} download={result.name}>
                Download 16-bit WAV <span aria-hidden>↓</span>
              </md-filled-button>
            )}
            <md-outlined-button class="btn btn--outlined" type="button" onClick={startAgain}>
              Clean another song
            </md-outlined-button>
            <p className="fineprint">Choose another preset to process a new song.</p>
          </section>
        </StepPage>
      )}

      <footer className="footer">
        <p className="footer__brandline"><strong>TRUETONE</strong> - AI-generated music cleanup that runs in your browser.</p>
      </footer>

      <AdSenseBanner />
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
      <h1 className="md-typescale-headline-large">{title}</h1>
      <p className="step-subtitle">{subtitle}</p>
      {children}
    </main>
  );
}

function ContentPage({ eyebrow, title, intro, children }: {
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <main className="step-page content-page">
      <p className="eyebrow">{eyebrow} / TRUETONE</p>
      <h1>{title}</h1>
      <p className="step-subtitle">{intro}</p>
      <div className="content-grid">{children}</div>
    </main>
  );
}

function AdSenseBanner() {
  useEffect(() => {
    const adsWindow = window as Window & { adsbygoogle?: unknown[] };
    adsWindow.adsbygoogle = adsWindow.adsbygoogle || [];
    adsWindow.adsbygoogle.push({});
  }, []);
  return (
    <aside className="ad-slot ad-slot--bottom" aria-label="Advertisement">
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
