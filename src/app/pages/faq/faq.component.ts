import { Component } from '@angular/core';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-faq-page',
  standalone: true,
  imports: [MatExpansionModule, MatIconModule, MatButtonModule, RouterLink],
  template: `
    <main class="page">
      <p class="eyebrow">Help</p>
      <h1 class="mat-sys-headline-large">Before you press clean</h1>
      <mat-accordion multi>
        @for (item of items; track item.q) {
          <mat-expansion-panel>
            <mat-expansion-panel-header><mat-panel-title>{{ item.q }}</mat-panel-title></mat-expansion-panel-header>
            <p>{{ item.a }}</p>
          </mat-expansion-panel>
        }
      </mat-accordion>
      <div class="cta"><a mat-flat-button routerLink="/"><mat-icon iconPositionStart>play_arrow</mat-icon>Open the cleaner</a></div>
    </main>`,
  styles: [`
    .page{max-width:820px;margin:0 auto;padding:40px 0 8px}
    .eyebrow{margin:0 0 12px;color:var(--mat-sys-primary);font:var(--mat-sys-label-large);letter-spacing:.08em;text-transform:uppercase}
    h1{margin:0 0 20px}
    mat-expansion-panel{margin-bottom:12px;box-shadow:none;border:1px solid var(--mat-sys-outline-variant);border-radius:var(--mat-sys-corner-medium);overflow:hidden;background:var(--mat-sys-surface-container-lowest)}
    mat-expansion-panel p{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-medium);line-height:1.6}
    .cta{margin-top:28px}
  `],
})
export class FaqComponent {
  readonly items = [
    { q: 'What gets removed?', a: 'Common high-pitched watermark-like tones and artifacts. Stronger presets can soften real detail.' },
    { q: 'Where does processing happen?', a: 'In your browser. Nothing is uploaded.' },
    { q: 'What can I download?', a: 'A 16-bit PCM WAV at the same sample rate as your source file.' },
    { q: 'Which generators does it suit?', a: 'Suno, Udio, Stable Audio, AIVA, Boomy, and similar tools. Use audio you own or may edit.' },
    { q: 'Will it change the music?', a: 'It can soften wanted highs. Start with Balanced.' },
    { q: 'Do I have to watch a video?', a: 'No. It never blocks your download.' },
  ];
}
