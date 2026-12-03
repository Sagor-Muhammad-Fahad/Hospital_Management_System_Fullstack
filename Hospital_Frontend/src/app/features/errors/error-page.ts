import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslatePipe } from '../../shared/pipes/translate.pipe';

/** 403 / 404 page. */
@Component({
  selector: 'app-error-page',
  imports: [RouterLink, TranslatePipe],
  template: `
    <section class="err fade-in-up">
      <div class="code text-gradient">{{ code() }}</div>
      <div class="err-icon"><i class="bi" [class]="code() === 403 ? 'bi-shield-lock' : 'bi-signpost-split'"></i></div>
      <h1 class="h3">{{ (code() === 403 ? 'common.accessDenied' : 'common.pageNotFound') | t }}</h1>
      <p class="text-muted-2">{{ (code() === 403 ? 'common.accessDeniedText' : 'common.pageNotFoundText') | t }}</p>
      <a routerLink="/dashboard" class="btn btn-gradient px-4 mt-2"><i class="bi bi-house me-2"></i>{{ 'common.goHome' | t }}</a>
    </section>
  `,
  styles: `
    .err { text-align: center; padding: 6vh 1rem; }
    .code { font-family: 'Outfit', sans-serif; font-size: clamp(5rem, 14vw, 9rem); font-weight: 800; line-height: 1; }
    .err-icon { font-size: 2.2rem; color: var(--hms-primary); margin: .5rem 0 1rem; }
  `,
})
export class ErrorPage {
  private data = toSignal(inject(ActivatedRoute).data);
  readonly code = computed(() => (this.data()?.['code'] as number) ?? 404);
}
