# TRUETONE

AI music watermark remover for the browser. Drop in a downloaded AI song, choose a cleanup preset, watch it process locally, then download a 16-bit WAV.

Built with **Angular 22**, **Angular Material 3** (`@angular/material` M3 theme tokens and components), **Material Symbols**, and **Roboto / Roboto Flex**.

## Workflow

One linear Material stepper keeps the whole job in view:

1. **Start** — one line on what the tool does, then Get started.
2. **Add song** — drag-and-drop or browse.
3. **Preset** — pick a genre radio card, or open Advanced for manual controls.
4. **Clean** — live waveform, determinate progress, and a plain-language status line. An optional creator-support slot sits below the progress; watching anything is never required.
5. **Download** — the cleaned 16-bit WAV, plus a one-tap reset for the next song.

Audio is decoded, cleaned, and encoded on the device (Web Audio + a dedicated worker). Nothing is uploaded.

## Layout

```
src/app/
  app.component.*            top app bar (mat-toolbar + mat-menu), footer, ad slot
  app.routes.ts              workspace, FAQ, privacy
  core/
    truetone-store.service   signal store: file, settings, progress, result
  audio/                     FFT/STFT engine, presets, WAV encoder, worker
  shared/                    custom components Material 3 does not provide
    tru-logo/                project logo lockup (supplied artwork)
    dropzone/                file dropzone
    waveform-viewer/         canvas waveform
    ad-banner/               AdSense slot (footer)
    creator-support/         optional support-video placeholder
    advanced-settings/       composite of official Material form controls
  pages/
    workspace/               Material stepper workflow
    faq/  privacy/  not-found/
```

Custom components exist only where Material 3 has no equivalent (logo, dropzone, waveform, ad slots). Everything else uses official Material components: toolbar, menu, icon button, cards, chips, radio group, sliders, slide toggle, select, expansion panel, stepper, and progress bar. Colors, typography, shape, elevation, and state layers come from the M3 system tokens in `src/styles.scss`.

Logo assets live in `public/assets/logo-full.svg` and `public/assets/logo-icon.svg`; the icon also serves as the favicon.

## Run

```bash
npm install
npm start        # ng serve
npm run build    # output in dist/app/browser
npm run typecheck
npm run test:dsp
```

Deploy the contents of `dist/app/browser/` to the host root (`https://truetone.au`) with SPA fallback to `index.html` for `/faq` and `/privacy`. `ads.txt`, `robots.txt`, `sitemap.xml`, and `sw.js` are served from `public/`.

## Notes

- Output is fixed at 16-bit PCM WAV.
- Cleanup is best-effort spectral processing; aggressive settings can affect wanted high frequencies. Only process audio you have the rights to edit.
- No open-source license is declared yet; all rights reserved unless a separate license is added.
