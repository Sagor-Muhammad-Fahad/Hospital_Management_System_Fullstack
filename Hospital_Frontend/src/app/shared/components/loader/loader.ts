import { Component, computed, input } from '@angular/core';

/**
 * Loading indicator.
 *   <app-loader />                     -> skeleton table rows (default 5)
 *   <app-loader type="spinner" />      -> centered spinner
 *   <app-loader type="cards" [rows]="4" />
 */
@Component({
  selector: 'app-loader',
  template: `
    @switch (type()) {
      @case ('spinner') {
        <div class="d-flex justify-content-center align-items-center py-5">
          <div class="hms-spinner"></div>
        </div>
      }
      @case ('cards') {
        <div class="row g-3">
          @for (r of rowArr(); track $index) {
            <div class="col-sm-6 col-xl-3"><div class="skeleton" style="height: 110px; border-radius: 16px"></div></div>
          }
        </div>
      }
      @default {
        <div class="p-3">
          @for (r of rowArr(); track $index) {
            <div class="d-flex align-items-center gap-3 py-2">
              <div class="skeleton" style="width: 40px; height: 40px; border-radius: 12px"></div>
              <div class="flex-grow-1">
                <div class="skeleton mb-2" style="height: 12px; width: 40%"></div>
                <div class="skeleton" style="height: 10px; width: 25%"></div>
              </div>
              <div class="skeleton d-none d-md-block" style="height: 12px; width: 15%"></div>
            </div>
          }
        </div>
      }
    }
  `,
  styles: `
    .hms-spinner { width: 42px; height: 42px; border-radius: 50%; border: 3px solid rgba(var(--hms-primary-rgb), .18); border-top-color: var(--hms-primary); animation: spin .8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg) } }
  `,
})
export class Loader {
  readonly type = input<'rows' | 'spinner' | 'cards'>('rows');
  readonly rows = input<number>(5);
  readonly rowArr = computed(() => Array.from({ length: this.rows() }));
}

export { Loader as LoaderComponent };
