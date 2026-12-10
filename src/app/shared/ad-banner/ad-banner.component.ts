import { AfterViewInit, Component } from '@angular/core';

/** Custom component: Material 3 has no advertising slot. Lazily pushes the AdSense unit. */
@Component({
  selector: 'app-ad-banner',
  standalone: true,
  template: `
    <aside class="ad" aria-label="Advertisement">
      <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-3076317042249923"
        data-ad-slot="7064928067" data-ad-format="auto" data-full-width-responsive="true"></ins>
    </aside>`,
  styles: [`
    .ad{display:block;min-height:92px;margin:28px 0 0}
    .adsbygoogle{display:block;width:100%}
  `],
})
export class AdBannerComponent implements AfterViewInit {
  ngAfterViewInit() {
    const w = window as unknown as { adsbygoogle?: unknown[] };
    w.adsbygoogle = w.adsbygoogle || [];
    w.adsbygoogle.push({});
  }
}
