import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-privacy-page',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  template: `
    <main class="page">
      <p class="eyebrow">Privacy</p>
      <h1 class="mat-sys-headline-large">Your song never leaves the tab</h1>
      <div class="grid">
        @for (card of cards; track card.title) {
          <mat-card appearance="outlined">
            <mat-card-header>
              <span mat-card-avatar class="avatar"><mat-icon>{{ card.icon }}</mat-icon></span>
              <mat-card-title>{{ card.title }}</mat-card-title>
            </mat-card-header>
            <mat-card-content><p>{{ card.body }}</p></mat-card-content>
          </mat-card>
        }
      </div>
    </main>`,
  styles: [`
    .page{max-width:960px;margin:0 auto;padding:40px 0 8px}
    .eyebrow{margin:0 0 12px;color:var(--mat-sys-primary);font:var(--mat-sys-label-large);letter-spacing:.08em;text-transform:uppercase}
    h1{margin:0}
    .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-top:24px}
    .avatar{display:grid;place-items:center;background:var(--mat-sys-primary-container);color:var(--mat-sys-on-primary-container)}
    mat-card-content p{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-medium);line-height:1.65}
    @media(max-width:640px){.grid{grid-template-columns:1fr}}
  `],
})
export class PrivacyComponent {
  readonly cards = [
    { icon: 'laptop', title: 'Local', body: 'Decoding, cleanup, and WAV writing happen in this tab.' },
    { icon: 'cloud_off', title: 'No upload', body: 'No upload. No account.' },
    { icon: 'download', title: 'Download', body: 'Created in memory. Close the tab and it is gone.' },
    { icon: 'ads_click', title: 'Advertising', body: 'Ad providers may use cookies under their own policies. Audio stays local.' },
  ];
}
