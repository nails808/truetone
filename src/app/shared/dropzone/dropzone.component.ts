import { Component, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

/** Custom component: Material 3 has no file-dropzone component. Built on M3 surface/shape tokens. */
@Component({
  selector: 'app-dropzone',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  template: `
    <mat-card
      appearance="outlined"
      class="dropzone"
      [class.dragging]="dragging"
      [class.disabled]="disabled()"
      role="button"
      tabindex="0"
      aria-label="Choose an AI-generated song audio file"
      [attr.aria-disabled]="disabled()"
      (click)="pick()"
      (keydown)="onKey($event)"
      (dragover)="onDragOver($event)"
      (dragleave)="dragging = false"
      (drop)="onDrop($event)"
    >
      <mat-card-content class="content">
        <span class="icon-wrap"><mat-icon>upload_file</mat-icon></span>
        <strong>{{ hasFile() ? 'Replace song file' : 'Drop an AI song file' }}</strong>
        <span class="hint">WAV · AIFF · MP3 · FLAC · OGG · M4A</span>
        <span class="hint">or tap to browse</span>
      </mat-card-content>
    </mat-card>
    <input #input type="file" accept="audio/*,.wav,.mp3,.flac,.ogg,.aiff,.aif,.m4a" hidden
      (change)="onInput($event)" />`,
  styles: [`
    :host{display:block}
    .dropzone{min-height:190px;border:2px dashed var(--mat-sys-outline-variant);border-radius:var(--mat-sys-corner-large);background:var(--mat-sys-surface-container-lowest);cursor:pointer;transition:background-color .18s,border-color .18s}
    .dropzone:hover,.dropzone:focus-visible{border-color:var(--mat-sys-primary);background:var(--mat-sys-surface-container-low);outline:none}
    .dropzone.dragging{border-color:var(--mat-sys-primary);background:var(--mat-sys-primary-container)}
    .dropzone.disabled{cursor:not-allowed;opacity:.55}
    .content{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;min-height:190px;text-align:center}
    .icon-wrap{display:grid;place-items:center;width:52px;height:52px;border-radius:var(--mat-sys-corner-medium);background:var(--mat-sys-primary-container);color:var(--mat-sys-on-primary-container)}
    .icon-wrap mat-icon{font-size:26px;width:26px;height:26px}
    strong{font:var(--mat-sys-title-medium);color:var(--mat-sys-on-surface)}
    .hint{color:var(--mat-sys-on-surface-variant);font:var(--mat-sys-body-small)}
  `],
})
export class DropzoneComponent {
  readonly hasFile = input(false);
  readonly disabled = input(false);
  readonly fileSelected = output<File>();
  private readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('input');
  dragging = false;

  pick() { if (!this.disabled()) this.inputEl()?.nativeElement.click(); }
  onKey(e: KeyboardEvent) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.pick(); } }
  onDragOver(e: DragEvent) { e.preventDefault(); if (!this.disabled()) this.dragging = true; }
  onDrop(e: DragEvent) {
    e.preventDefault(); this.dragging = false;
    const f = e.dataTransfer?.files?.[0];
    if (f && !this.disabled()) this.fileSelected.emit(f);
  }
  onInput(e: Event) {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.fileSelected.emit(f);
    input.value = '';
  }
}
