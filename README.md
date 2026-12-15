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

## Notes

- Output is fixed at 16-bit PCM WAV.
- Cleanup is best-effort spectral processing; aggressive settings can affect wanted high frequencies. Only process audio you have the rights to edit.
- No open-source license is declared yet; all rights reserved unless a separate license is added.
