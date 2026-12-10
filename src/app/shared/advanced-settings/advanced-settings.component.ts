import { Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';
import { PRESETS } from '../../audio/presets';
import { TruetoneStore } from '../../core/truetone-store.service';

/** Composite form built from official Material controls. */
@Component({
  selector: 'app-advanced-settings',
  standalone: true,
  imports: [FormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatSliderModule, MatSlideToggleModule],
  template: `
    <div class="grid">
      <mat-form-field appearance="outline" class="full">
        <mat-label>Genre preset</mat-label>
        <mat-select [value]="store.settings().genre" (selectionChange)="store.applyPreset($event.value)" [disabled]="store.busy()">
          @for (p of presets; track p.id) { <mat-option [value]="p.id">{{ p.label }}</mat-option> }
        </mat-select>
      </mat-form-field>

      <div class="row">
        <span class="label">Texture variation</span>
        <mat-slide-toggle [checked]="s().humanise" (change)="store.patch('humanise', $event.checked)" [disabled]="store.busy()" aria-label="Texture variation" />
      </div>

      @for (ctl of sliders; track ctl.key) {
        <div class="slider-row" [class.disabled]="!s().humanise && ctl.humaniseOnly">
          <span class="label">{{ ctl.label }} <span class="value">{{ ctl.format(s()[ctl.key]) }}</span></span>
          <mat-slider [min]="ctl.min" [max]="ctl.max" [step]="ctl.step" [disabled]="store.busy() || (!s().humanise && ctl.humaniseOnly)">
            <input matSliderStartThumb [value]="s()[ctl.key]" (valueChange)="store.patch(ctl.key, $event)" [attr.aria-label]="ctl.label" />
          </mat-slider>
        </div>
      }

      <div class="band">
        <mat-form-field appearance="outline">
          <mat-label>Watermark low (Hz)</mat-label>
          <input matInput type="number" min="2000" max="20000" step="100" [ngModel]="s().watermarkLow" (ngModelChange)="store.patch('watermarkLow', $any($event))" [disabled]="store.busy()" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Watermark high (Hz)</mat-label>
          <input matInput type="number" min="2000" max="22000" step="100" [ngModel]="s().watermarkHigh" (ngModelChange)="store.patch('watermarkHigh', $any($event))" [disabled]="store.busy()" />
        </mat-form-field>
      </div>
      <p class="note">16-bit WAV · original sample rate</p>
    </div>`,
  styles: [`
    .grid{display:grid;gap:16px;padding-top:16px}
    .full{width:100%}
    .row{display:flex;justify-content:space-between;align-items:center}
    .label{font:var(--mat-sys-title-small);color:var(--mat-sys-on-surface)}
    .value{float:right;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-small)}
    .slider-row{display:grid;gap:4px}
    .slider-row.disabled{opacity:.45}
    mat-slider{width:100%}
    .band{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .note{margin:0;color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-small)}
    @media(max-width:560px){.band{grid-template-columns:1fr}}
  `],
})
export class AdvancedSettingsComponent {
  protected readonly store = inject(TruetoneStore);
  protected readonly presets = PRESETS;
  protected readonly s = this.store.settings;

  protected readonly sliders: {
    key: 'strength' | 'cents' | 'jitterMs' | 'reductionDb' | 'propDecrease';
    label: string; min: number; max: number; step: number; humaniseOnly?: boolean;
    format: (v: number) => string;
  }[] = [
    { key: 'strength', label: 'Amount', min: 0, max: 1, step: 0.01, humaniseOnly: true, format: (v) => `${Math.round(v * 100)}%` },
    { key: 'cents', label: 'Pitch variation', min: 0, max: 20, step: 0.5, humaniseOnly: true, format: (v) => `${v.toFixed(1)} ct` },
    { key: 'jitterMs', label: 'Timing variation', min: 0, max: 10, step: 0.1, humaniseOnly: true, format: (v) => `${v.toFixed(1)} ms` },
    { key: 'reductionDb', label: 'Watermark reduction', min: 0, max: 40, step: 1, format: (v) => `${v.toFixed(0)} dB` },
    { key: 'propDecrease', label: 'Artifact and noise reduction', min: 0, max: 1, step: 0.01, format: (v) => `${Math.round(v * 100)}%` },
  ];
}
