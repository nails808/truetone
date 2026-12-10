import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tru-logo',
  standalone: true,
  template: `<img class="logo" [src]="variant() === 'icon' ? 'assets/logo-icon.svg' : 'assets/logo-full.svg'" alt="TRUETONE" [style.height.px]="height()" />`,
  styles: [`.logo{display:block;width:auto;max-width:100%;object-fit:contain}`],
})
export class TruLogoComponent {
  readonly variant = input<'full' | 'icon'>('full');
  readonly height = input<number>(30);
}
