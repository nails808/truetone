import { AfterViewInit, Component, ElementRef, OnChanges, SimpleChanges, inject, input, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';

/** Custom canvas waveform. Material 3 has no audio waveform component. */
@Component({
  selector: 'app-waveform-viewer',
  standalone: true,
  template: `<div #wrap class="wave"><canvas #canvas role="img" aria-label="Waveform of the loaded audio"></canvas></div>`,
  styles: [`
    .wave{border:1px solid var(--mat-sys-outline-variant);border-radius:var(--mat-sys-corner-medium);background:var(--mat-sys-surface-container-lowest);overflow:hidden}
    canvas{display:block;width:100%;height:148px}
  `],
})
export class WaveformViewerComponent implements AfterViewInit, OnChanges {
  readonly peaks = input<Float32Array | null>(null);
  readonly progress = input(0);
  readonly active = input(false);
  private readonly wrap = viewChild<ElementRef<HTMLDivElement>>('wrap');
  private readonly canvasEl = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly doc = inject(DOCUMENT);
  private ro?: ResizeObserver;

  ngAfterViewInit() {
    this.draw();
    const wrap = this.wrap()?.nativeElement;
    if (wrap && typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.draw());
      this.ro.observe(wrap);
    }
  }
  ngOnChanges(_: SimpleChanges) { this.draw(); }

  private draw() {
    const canvas = this.canvasEl()?.nativeElement;
    const wrap = this.wrap()?.nativeElement;
    if (!canvas || !wrap) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, wrap.clientWidth);
    const height = 148;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const cs = getComputedStyle(canvas);
    const primary = cs.getPropertyValue('--mat-sys-primary').trim() || '#6750a4';
    const outline = cs.getPropertyValue('--mat-sys-outline').trim() || '#79747e';

    ctx.strokeStyle = outline;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2 + 0.5);
    ctx.lineTo(width, height / 2 + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const peaks = this.peaks();
    if (!peaks || peaks.length === 0) {
      ctx.fillStyle = outline;
      ctx.font = '11px Roboto, sans-serif';
      ctx.fillText('NO SIGNAL', 14, height / 2 - 12);
      return;
    }
    const mid = height / 2;
    const amp = height * 0.42;
    const cols = Math.min(peaks.length, Math.floor(width));
    const barWidth = width / cols;
    const progressX = width * Math.min(1, Math.max(0, this.progress()));
    const done = this.progress() >= 1;
    for (let i = 0; i < cols; i++) {
      const v = peaks[Math.floor((i / cols) * peaks.length)];
      const h = Math.max(1, v * amp);
      const x = i * barWidth;
      ctx.fillStyle = x <= progressX && (this.active() || done) ? primary : outline;
      ctx.globalAlpha = x <= progressX ? 0.95 : 0.35;
      ctx.fillRect(x, mid - h, Math.max(1, barWidth - 0.5), h * 2);
    }
    ctx.globalAlpha = 1;
    if (this.active() && this.progress() > 0 && this.progress() < 1) {
      ctx.strokeStyle = primary;
      ctx.beginPath();
      ctx.moveTo(progressX + 0.5, 0);
      ctx.lineTo(progressX + 0.5, height);
      ctx.stroke();
    }
  }
  ngOnDestroy() { this.ro?.disconnect(); }
}
