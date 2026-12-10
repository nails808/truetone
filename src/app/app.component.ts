import { Component, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { filter } from 'rxjs';
import { TruLogoComponent } from './shared/tru-logo/tru-logo.component';
import { AdBannerComponent } from './shared/ad-banner/ad-banner.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatToolbarModule,
    TruLogoComponent,
    AdBannerComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly doc = inject(DOCUMENT);

  constructor() {
    this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => this.applySeo(e.urlAfterRedirects));
  }

  private applySeo(url: string) {
    const path = url.split('?')[0].split('#')[0] || '/';
    let canonical = 'https://truetone.au/';
    let title = 'AI Music Watermark Remover | TRUETONE';
    let description = 'Remove common watermarks and audio artifacts from AI-generated music. Process songs in your browser and export clean 16-bit WAV files.';

    if (path.startsWith('/faq')) {
      canonical = 'https://truetone.au/faq';
      title = 'AI Music Watermark Removal FAQ | TRUETONE';
      description = 'Answers about AI music watermark and artifact removal, supported generators, privacy, and WAV downloads.';
    } else if (path.startsWith('/privacy')) {
      canonical = 'https://truetone.au/privacy';
      title = 'Privacy & Local Audio Processing | TRUETONE';
      description = 'Learn how TRUETONE processes audio locally and handles your files and advertising data.';
    }

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: canonical });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });

    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.rel = 'canonical';
      this.doc.head.appendChild(link);
    }
    link.href = canonical;
  }
}
