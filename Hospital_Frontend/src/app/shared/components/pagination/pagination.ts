import { Component, Pipe, PipeTransform, computed, input, model } from '@angular/core';
import { TranslatePipe, BnNumberPipe } from '../../pipes/translate.pipe';

/**
 * Client-side pagination.
 *   @for (p of filtered() | paginate: page() : pageSize; track p.patientId) { ... }
 *   <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
 * where `page = signal(1)`.
 */
@Component({
  selector: 'app-pagination',
  imports: [TranslatePipe, BnNumberPipe],
  template: `
    @if (total() > 0) {
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-3 border-top">
        <small class="text-muted-2">
          {{ (from() | bnNum) }}–{{ (to() | bnNum) }} {{ 'common.of' | t }} {{ (total() | bnNum) }}
        </small>
        @if (pages() > 1) {
          <nav aria-label="pagination">
            <ul class="pagination pagination-sm mb-0 hms-pagination">
              <li class="page-item" [class.disabled]="page() === 1">
                <button class="page-link" (click)="go(page() - 1)" [attr.aria-label]="'common.previous' | t"><i class="bi bi-chevron-left"></i></button>
              </li>
              @for (p of visible(); track $index) {
                @if (p === 0) {
                  <li class="page-item disabled"><span class="page-link">…</span></li>
                } @else {
                  <li class="page-item" [class.active]="p === page()">
                    <button class="page-link" (click)="go(p)">{{ p | bnNum }}</button>
                  </li>
                }
              }
              <li class="page-item" [class.disabled]="page() === pages()">
                <button class="page-link" (click)="go(page() + 1)" [attr.aria-label]="'common.next' | t"><i class="bi bi-chevron-right"></i></button>
              </li>
            </ul>
          </nav>
        }
      </div>
    }
  `,
  styles: `
    .hms-pagination { gap: 4px; flex-wrap: wrap; }
    .hms-pagination .page-link { border-radius: 8px !important; border: 1px solid var(--hms-border); background: var(--hms-surface); color: var(--hms-text); min-width: 32px; text-align: center; }
    .hms-pagination .page-item.active .page-link { background: var(--hms-gradient); border-color: transparent; color: #fff; }
    .hms-pagination .page-link:focus { box-shadow: 0 0 0 3px rgba(var(--hms-primary-rgb), .2); }
  `,
})
export class Pagination {
  readonly total = input<number>(0);
  readonly pageSize = input<number>(10);
  readonly page = model<number>(1);

  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly from = computed(() => (this.total() === 0 ? 0 : (this.page() - 1) * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));

  /** page numbers with 0 as ellipsis */
  readonly visible = computed(() => {
    const total = this.pages();
    const cur = Math.min(this.page(), total);
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const out: number[] = [1];
    const start = Math.max(2, cur - 1);
    const end = Math.min(total - 1, cur + 1);
    if (start > 2) out.push(0);
    for (let i = start; i <= end; i++) out.push(i);
    if (end < total - 1) out.push(0);
    out.push(total);
    return out;
  });

  go(p: number): void {
    if (p >= 1 && p <= this.pages()) this.page.set(p);
  }
}
export { Pagination as PaginationComponent };

/** Slices an array for the current page.  items | paginate: page : pageSize */
@Pipe({ name: 'paginate' })
export class PaginatePipe implements PipeTransform {
  transform<T>(items: T[] | null | undefined, page: number, pageSize: number): T[] {
    if (!items) return [];
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    const p = Math.min(Math.max(1, page), pages);
    return items.slice((p - 1) * pageSize, p * pageSize);
  }
}
