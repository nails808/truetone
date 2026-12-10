import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    <main class="page">
      <mat-icon class="big">search_off</mat-icon>
      <h1 class="mat-sys-headline-large">That page isn’t here</h1>
      <p>The cleaner is on the home page.</p>
      <a mat-flat-button routerLink="/"><mat-icon iconPositionStart>home</mat-icon>Go to the cleaner</a>
    </main>`,
  styles: [`
    .page{max-width:640px;margin:0 auto;padding:72px 0;text-align:center}
    .big{font-size:56px;width:56px;height:56px;color:var(--mat-sys-primary)}
    p{color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-large)}
  `],
})
export class NotFoundComponent {}
