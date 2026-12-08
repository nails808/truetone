# TRUETONE

**A browser-based audio cleanup studio.** Reduce common high-frequency artifacts, tame background noise, and add subtle human movement — without sending audio to a server.

TRUETONE is a responsive commercial web application built with React, Vite, and TypeScript. Audio decoding, processing, and WAV encoding happen locally in the visitor’s browser.

## Product overview

- **Private by design:** audio is read from a local file and processed in memory. The app does not upload audio or require an account.
- **Audio cleanup:** high-band residual gating, narrow notch filters, and spectral noise reduction.
- **Humanise controls:** optional pitch drift, envelope movement, and micro-timing variation.
- **Genre presets:** Balanced, House, Techno, Folk / Acoustic, Rock, and Hip-hop, with adjustable parameters.
- **16-bit WAV export:** PCM WAV at the source sample rate.
- **Progress page:** a dedicated `/processing` view with a live progress bar, waveform, and plain-language processing steps.
- **Responsive interface:** designed for desktop and mobile browsers.

## Try it locally

Requirements: Node.js 20 or newer and npm.

```bash
git clone https://github.com/nails808/truetone.git
cd truetone
npm install
npm run dev
```

Open the local URL printed by Vite. Select an audio file, adjust the controls if desired, and choose **Process audio**.

## Build and test

```bash
npm run typecheck   # strict TypeScript check
npm run test:dsp    # DSP/WAV smoke test
npm run build       # production output in dist/
npm run preview     # preview the production build locally
```

## Deployment

TRUETONE is a static site. Build it with `npm run build` and deploy `dist/` to a static host.

The host must serve `index.html` as the fallback for application routes such as `/processing` (SPA history fallback). Serve the production site over HTTPS to support modern browser APIs and secure contexts.

## Advertising

The top responsive banner is configured for Google AdSense publisher `ca-pub-3076317042249923`, ad slot `7064928067`. The publisher script is loaded in the document head, and `public/ads.txt` contains the publisher authorization record.

The bottom Monetag banner and the processing-page rewarded-video area remain **visual placeholders**. No Monetag or rewarded-video scripts are integrated; the video placeholder does not play and never blocks processing or downloads.

Before production ad serving, confirm the site with Google, configure any required privacy disclosures and consent flow, and ensure `https://<your-domain>/ads.txt` is publicly accessible after deployment.

## Technology

- React 18, TypeScript, Vite
- Web Audio API and `OfflineAudioContext` for decoding and notch filtering
- Custom radix-2 FFT / STFT processing in a Web Worker
- Local PCM WAV encoder (16-bit)

## Limitations

- WAV is the only export format; MP3 and FLAC encoding are not included.
- Browser DSP is a best-effort implementation and is not bit-identical to the original Python pipeline.
- Aggressive cleanup can affect wanted high-frequency content. Preview results and adjust settings to suit the source.
- Supported input formats depend on the browser’s native `decodeAudioData` support.

## Commercial use and rights

This repository does not currently declare an open-source license. All rights are reserved by the project owner unless a separate written license says otherwise. Do not assume that public availability grants permission to reuse or redistribute the code.

Users are responsible for ensuring they have the rights to process their audio and for complying with applicable copyright law and third-party service terms.
