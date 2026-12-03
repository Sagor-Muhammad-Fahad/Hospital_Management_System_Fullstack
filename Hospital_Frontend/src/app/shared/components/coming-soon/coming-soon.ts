import { Component } from '@angular/core';
import { TranslatePipe } from '../../pipes/translate.pipe';

/** Placeholder page for features that are still being built. */
@Component({
  selector: 'app-coming-soon',
  imports: [TranslatePipe],
  template: `
    <div class="hms-card fade-in-up text-center p-5 mt-4">
      <div class="mx-auto mb-3 d-grid" style="width:80px;height:80px;border-radius:24px;place-items:center;background:var(--hms-gradient-soft);color:var(--hms-primary);font-size:2rem">
        <i class="bi bi-cone-striped"></i>
      </div>
      <h1 class="h4">{{ 'common.comingSoon' | t }}</h1>
    </div>
  `,
})
export class ComingSoon {}
