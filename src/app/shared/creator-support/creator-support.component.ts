import { Component } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

/** Custom component: Material 3 has no ad/rewarded-video component. */
@Component({
  selector: 'app-creator-support',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  template: `
    <mat-card appearance="outlined" class="support">
      <mat-card-content>
        <span class="tag">SUPPORT</span>
        <h3>Optional video</h3>
        <p class="note"><mat-icon>check_circle</mat-icon> Not required to download.</p>
      </mat-card-content>
    </mat-card>`,
  styles: [`
    .support{margin-top:24px;border-radius:var(--mat-sys-corner-large);background:var(--mat-sys-surface-container-low)}
    .tag{color:var(--mat-sys-primary);font:var(--mat-sys-label-small);letter-spacing:.08em}
    h3{margin:8px 0 6px;font:var(--mat-sys-title-medium)}
    p{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-medium)}
    .note{display:flex;align-items:center;gap:8px;margin-top:10px;color:var(--mat-sys-primary);font:var(--mat-sys-body-medium)}
    .note mat-icon{font-size:18px;width:18px;height:18px}
  `],
})
export class CreatorSupportComponent {}
