import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/workspace/workspace.component').then((m) => m.WorkspaceComponent),
    data: {
      title: 'AI Music Watermark Remover | TRUETONE',
      description:
        'Remove common watermarks and audio artifacts from AI-generated music. Process songs in your browser and export clean 16-bit WAV files.',
    },
  },
  {
    path: 'faq',
    loadComponent: () => import('./pages/faq/faq.component').then((m) => m.FaqComponent),
    data: {
      title: 'AI Music Watermark Removal FAQ | TRUETONE',
      description:
        'Answers about AI music watermark and artifact removal, supported generators, privacy, and WAV downloads.',
    },
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./pages/privacy/privacy.component').then((m) => m.PrivacyComponent),
    data: {
      title: 'Privacy & Local Audio Processing | TRUETONE',
      description:
        'Learn how TRUETONE processes audio locally and handles your files and advertising data.',
    },
  },
  { path: '**', loadComponent: () => import('./pages/not-found/not-found.component').then((m) => m.NotFoundComponent) },
];
