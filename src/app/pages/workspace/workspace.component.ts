import { Component, effect, inject, viewChild } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { PRESETS } from '../../audio/presets';
import { TruLogoComponent } from '../../shared/tru-logo/tru-logo.component';
import { TruetoneStore } from '../../core/truetone-store.service';
import { DropzoneComponent } from '../../shared/dropzone/dropzone.component';
import { WaveformViewerComponent } from '../../shared/waveform-viewer/waveform-viewer.component';
import { CreatorSupportComponent } from '../../shared/creator-support/creator-support.component';
import { AdvancedSettingsComponent } from '../../shared/advanced-settings/advanced-settings.component';

@Component({
  selector: 'app-workspace-page',
  standalone: true,
  imports: [
    MatStepperModule, MatButtonModule, MatCardModule, MatChipsModule,
    MatExpansionModule, MatIconModule, MatProgressBarModule, MatRadioModule,
    DropzoneComponent, WaveformViewerComponent, CreatorSupportComponent,
    AdvancedSettingsComponent, TruLogoComponent,
  ],
  template: `
    <main class="workspace">
      <mat-stepper linear #stepper class="flow" (selectionChange)="onStepChange($event.selectedIndex)">
        <!-- Start -->
        <mat-step [stepControl]="readyControl" label="Start">
          <section class="start">
            <app-tru-logo variant="icon" [height]="64" />
            <h1 class="mat-sys-display-medium">Remove watermarks from AI music.</h1>
            <p class="lede">Clean AI songs locally. Download a 16-bit WAV.</p>
            <mat-chip-set aria-label="Example AI music services">
              @for (s of services; track s) { <mat-chip>{{ s }}</mat-chip> }
            </mat-chip-set>
            <div class="start-actions">
              <button mat-flat-button (click)="next(stepper)">Get started<mat-icon iconPositionEnd>arrow_forward</mat-icon></button>
            </div>
          </section>
        </mat-step>

        <!-- Add song -->
        <mat-step [stepControl]="songControl" label="Add song">
          <mat-card appearance="outlined" class="panel">
            <mat-card-header>
              <mat-card-title>Your file</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <app-dropzone [hasFile]="!!store.file()" [disabled]="store.busy()" (fileSelected)="onFile($event)" />
              @if (store.file(); as f) {
                <div class="meta">
                  <mat-chip-set>
                    <mat-chip><mat-icon matChipAvatar>music_note</mat-icon>{{ f.name }}</mat-chip>
                    <mat-chip>{{ size(f.size) }}</mat-chip>
                    @if (store.meta(); as m) {
                      <mat-chip>{{ m.channels === 1 ? 'Mono' : 'Stereo' }}</mat-chip>
                      <mat-chip>{{ (m.sampleRate / 1000).toFixed(1) }} kHz</mat-chip>
                      <mat-chip>{{ duration(m.duration) }}</mat-chip>
                    }
                  </mat-chip-set>
                </div>
              }
              <p class="privacy"><mat-icon>lock</mat-icon> Runs locally. Nothing uploaded.</p>
            </mat-card-content>
            <mat-card-actions align="end">
              <button mat-flat-button [disabled]="!store.file()" (click)="next(stepper)">Preset<mat-icon iconPositionEnd>arrow_forward</mat-icon></button>
            </mat-card-actions>
          </mat-card>
        </mat-step>

        <!-- Step 2: preset -->
        <mat-step [stepControl]="readyControl" label="Preset">
          <mat-card appearance="outlined" class="panel">
            <mat-card-header><mat-card-title>Preset</mat-card-title></mat-card-header>
            <mat-card-content>
              <mat-radio-group
                class="presets"
                aria-label="Cleanup presets"
                [value]="store.settings().genre"
                (change)="store.applyPreset($event.value)"
                [disabled]="store.busy()"
              >
                @for (p of presets; track p.id) {
                  <mat-card appearance="outlined" class="preset-card" [class.selected]="store.settings().genre === p.id">
                    <mat-card-content class="preset-body">
                      <mat-radio-button [value]="p.id" [attr.aria-label]="p.label" />
                      <div><strong>{{ p.label }}</strong><p>{{ p.notes }}</p></div>
                    </mat-card-content>
                  </mat-card>
                }
              </mat-radio-group>

              <mat-expansion-panel class="advanced">
                <mat-expansion-panel-header>
                  <mat-panel-title>Advanced</mat-panel-title>
                  <mat-panel-description>Fine-tune frequencies and strength</mat-panel-description>
                </mat-expansion-panel-header>
                <app-advanced-settings />
              </mat-expansion-panel>
            </mat-card-content>
            <mat-card-actions class="actions">
              <button mat-button (click)="back(stepper)">Back</button>
              <button mat-flat-button (click)="start(stepper)"><mat-icon iconPositionStart>auto_awesome</mat-icon>Clean song</button>
            </mat-card-actions>
          </mat-card>
        </mat-step>

        <!-- Step 3: clean -->
        <mat-step [stepControl]="readyControl" label="Clean">
          <mat-card appearance="outlined" class="panel">
            <mat-card-header>
              <mat-card-title>{{ store.status() === 'error' ? 'Cleanup stopped' : 'Cleaning…' }}</mat-card-title>
              <mat-card-subtitle>{{ store.stage() }} · {{ pct() }}%</mat-card-subtitle>
            </mat-card-header>
            <mat-card-content>
              <app-waveform-viewer [peaks]="store.meta()?.peaks ?? null" [progress]="store.progress()" [active]="store.busy()" />
              <mat-progress-bar mode="determinate" [value]="store.progress() * 100" aria-label="Cleanup progress" />
              <p class="status" aria-live="polite">{{ store.message() }}</p>
              @if (store.error(); as e) { <p class="error" role="alert">{{ e }}</p> }
              <app-creator-support />
            </mat-card-content>
            <mat-card-actions class="actions">
              @if (store.busy()) {
                <button mat-button (click)="store.cancel()">Cancel</button>
              } @else if (store.status() === 'error') {
                <button mat-button (click)="back(stepper)">Back to preset</button>
              } @else {
                <button mat-flat-button (click)="next(stepper)">Continue<mat-icon iconPositionEnd>arrow_forward</mat-icon></button>
              }
            </mat-card-actions>
          </mat-card>
        </mat-step>

        <!-- Step 4: download -->
        <mat-step label="Download">
          <mat-card appearance="outlined" class="panel done">
            <mat-card-content class="done-body">
              <span class="done-icon"><mat-icon>check</mat-icon></span>
              <h2>Ready</h2>
              @if (store.result(); as r) {
                <p class="file-line">{{ r.name }} · {{ size(r.size) }} · {{ (r.ms / 1000).toFixed(1) }}s</p>
                <p class="muted">16-bit WAV at the original sample rate.</p>
                <div class="done-actions">
                  <a mat-flat-button [href]="r.url" [download]="r.name"><mat-icon iconPositionStart>download</mat-icon>Download WAV</a>
                  <button mat-stroked-button (click)="again(stepper)">New song</button>
                </div>
              } @else {
                <p class="muted">Finish a cleanup first.</p>
                <button mat-flat-button (click)="stepper.selectedIndex = 0">Start</button>
              }
            </mat-card-content>
          </mat-card>
        </mat-step>
      </mat-stepper>
    </main>`,
  styles: [`
    .workspace{padding:32px 0 8px}
    .start{display:flex;flex-direction:column;align-items:center;gap:16px;max-width:640px;margin:0 auto;padding:24px 0 40px;text-align:center}
    h1{margin:0;color:var(--mat-sys-on-surface)}
    .lede{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-large)}
    .start-actions{display:flex;justify-content:center;margin-top:8px}
    .flow{background:transparent}
    .panel{border-radius:var(--mat-sys-corner-large);background:var(--mat-sys-surface-container-lowest)}
    .meta{margin-top:16px}
    .privacy{display:flex;align-items:center;gap:8px;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-medium)}
    .privacy mat-icon{font-size:18px;width:18px;height:18px;color:var(--mat-sys-primary)}
    .actions{display:flex;justify-content:space-between;padding:12px 16px 20px}
    .presets{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .preset-card{border-radius:var(--mat-sys-corner-medium);cursor:pointer}
    .preset-card.selected{background:var(--mat-sys-primary-container);border-color:var(--mat-sys-primary)}
    .preset-body{display:flex;gap:4px}
    .preset-body strong{font:var(--mat-sys-title-medium);color:var(--mat-sys-on-surface)}
    .preset-body p{margin:6px 0 0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-small);line-height:1.5}
    .advanced{margin-top:16px;border-radius:var(--mat-sys-corner-medium)}
    mat-progress-bar{margin-top:18px}
    .status{margin:14px 0 0;font:var(--mat-sys-body-large);color:var(--mat-sys-on-surface)}
    .error{margin:12px 0 0;padding:12px;border-radius:var(--mat-sys-corner-small);background:var(--mat-sys-error-container);color:var(--mat-sys-on-error-container);font:var(--mat-sys-body-medium)}
    .done-body{display:flex;flex-direction:column;align-items:center;gap:10px;padding:36px 20px;text-align:center}
    .done-icon{display:grid;place-items:center;width:64px;height:64px;border-radius:var(--mat-sys-corner-full);background:var(--mat-sys-primary-container);color:var(--mat-sys-on-primary-container)}
    .done-icon mat-icon{font-size:32px;width:32px;height:32px}
    .done-body h2{margin:0;font:var(--mat-sys-headline-small)}
    .file-line{margin:0;font:var(--mat-sys-body-medium);word-break:break-all}
    .muted{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-medium)}
    .done-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:8px}
    @media(max-width:840px){.presets{grid-template-columns:repeat(2,1fr)}}
    .start mat-chip-set{display:flex;justify-content:center;flex-wrap:wrap}
    @media(max-width:640px){
      .start h1{font-size:34px;line-height:40px}
      .lede{font-size:15px}
      :host ::ng-deep .mat-stepper-horizontal{overflow-x:hidden}
      :host ::ng-deep .mat-stepper-horizontal-line{min-width:14px}
      :host ::ng-deep .mat-step-header{padding:0 6px}
      :host ::ng-deep .mat-step-label{display:none}
      :host ::ng-deep .mat-step-header[aria-selected="true"] .mat-step-label{display:inline-block}
    }
    @media(max-width:540px){.presets{grid-template-columns:1fr}.workspace{padding-top:28px}}
  `],
})
export class WorkspaceComponent {
  protected readonly store = inject(TruetoneStore);
  protected readonly presets = PRESETS;
  protected readonly services = ['Suno', 'Udio', 'Stable Audio', 'AIVA', 'Boomy'];
  protected readonly songControl = new FormControl<string | null>(null, { validators: [Validators.required] });
  protected readonly readyControl = new FormControl('ready');
  private readonly stepperRef = viewChild<MatStepper>('stepper');

  constructor() {
    effect(() => {
      if (this.store.status() === 'done') {
        const s = this.stepperRef();
        if (s && s.selectedIndex === 3) s.next();
      }
    });
  }

  onFile(f: File) {
    this.store.setFile(f);
    this.songControl.setValue(f.name);
    this.songControl.updateValueAndValidity();
  }
  onStepChange(index: number) {
    if (index === 4 && this.store.status() !== 'done') {
      // Download step is only reachable after a completed run.
      const s = this.stepperRef();
      if (s) s.selectedIndex = this.store.busy() ? 3 : Math.min(3, s.selectedIndex);
    }
  }
  next(s: MatStepper) { s.next(); }
  back(s: MatStepper) { s.previous(); }
  start(s: MatStepper) {
    s.next();
    void this.store.run();
  }
  again(s: MatStepper) {
    this.store.reset();
    this.songControl.reset();
    s.reset();
  }
  pct() { return Math.round(this.store.progress() * 100); }
  size(b: number) { return b < 1048576 ? `${Math.round(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`; }
  duration(sec: number) { const t = Math.max(0, Math.round(sec)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
}
