import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { I18nService } from '../../../core/services/i18n.service';
import { ToastService } from '../../../core/services/toast.service';
import { environment } from '../../../../environments/environment';
import { TranslatePipe } from '../../pipes/translate.pipe';

export interface FileAttachment {
  fileId: number;
  fileName: string;
  filePath: string;
  fileType?: string;
  fileSizeBytes: number;
  entityType: string;
  entityId: number;
  uploadedAt?: string;
}

/**
 * Upload / list / download / delete files attached to any entity
 * (FileController: /api/file/...).
 *   <app-file-attachments entityType="Patient" [entityId]="patient.patientId" />
 */
@Component({
  selector: 'app-file-attachments',
  imports: [TranslatePipe, DatePipe],
  template: `
    <div class="hms-card">
      <div class="hms-card-header">
        <h3><i class="bi bi-paperclip text-primary"></i> {{ 'common.files' | t }}</h3>
        <span class="badge badge-soft-primary">{{ files().length }}</span>
      </div>
      <div class="hms-card-body">
        <label class="dropzone" [class.dragging]="dragging()"
               (dragover)="$event.preventDefault(); dragging.set(true)"
               (dragleave)="dragging.set(false)"
               (drop)="onDrop($event)">
          <input type="file" multiple hidden (change)="onPick($event)"
                 accept=".jpg,.jpeg,.png,.gif,.bmp,.webp,.svg,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv" />
          @if (uploading()) {
            <div class="spinner-border spinner-border-sm text-primary me-2"></div>
          } @else {
            <i class="bi bi-cloud-arrow-up"></i>
          }
          <span>{{ 'common.dropFiles' | t }}</span>
          <small class="text-muted-2">PDF, DOC, XLS, JPG, PNG · max 10 MB</small>
        </label>

        @if (files().length === 0) {
          <p class="text-muted-2 text-center small mt-3 mb-0">{{ 'common.noFiles' | t }}</p>
        } @else {
          <ul class="file-list mt-3">
            @for (f of files(); track f.fileId) {
              <li>
                <div class="file-ic" [class.img]="isImage(f)"><i class="bi" [class]="icon(f)"></i></div>
                <div class="flex-grow-1 min-w-0">
                  <a class="file-name" [href]="url(f)" target="_blank" rel="noopener">{{ f.fileName }}</a>
                  <small class="text-muted-2">{{ size(f.fileSizeBytes) }} · {{ f.uploadedAt | date: 'mediumDate' }}</small>
                </div>
                <button class="btn btn-icon btn-sm btn-soft-info" (click)="download(f)" [title]="'common.download' | t"><i class="bi bi-download"></i></button>
                @if (auth.hasRole('Admin')) {
                  <button class="btn btn-icon btn-sm btn-soft-danger" (click)="remove(f)" [title]="'common.delete' | t"><i class="bi bi-trash3"></i></button>
                }
              </li>
            }
          </ul>
        }
      </div>
    </div>
  `,
  styles: `
    .dropzone { display: flex; flex-direction: column; align-items: center; gap: .35rem; padding: 1.4rem; border: 2px dashed var(--hms-border); border-radius: 14px; cursor: pointer; text-align: center; transition: all .2s ease; color: var(--hms-text-muted); font-size: .9rem; }
    .dropzone i { font-size: 1.8rem; color: var(--hms-primary); }
    .dropzone:hover, .dropzone.dragging { border-color: var(--hms-primary); background: rgba(var(--hms-primary-rgb), .05); }
    .file-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: .5rem; }
    .file-list li { display: flex; align-items: center; gap: .75rem; padding: .6rem .75rem; border: 1px solid var(--hms-border); border-radius: 12px; }
    .file-ic { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; background: rgba(var(--hms-accent-rgb), .12); color: var(--hms-accent); flex-shrink: 0; }
    .file-ic.img { background: rgba(139,92,246,.12); color: #8b5cf6; }
    .file-name { display: block; font-weight: 600; font-size: .88rem; color: var(--hms-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .min-w-0 { min-width: 0; }
  `,
})
export class FileAttachments implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private i18n = inject(I18nService);
  readonly auth = inject(AuthService);

  readonly entityType = input.required<string>();
  readonly entityId = input.required<number>();

  readonly files = signal<FileAttachment[]>([]);
  readonly uploading = signal(false);
  readonly dragging = signal(false);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.get<FileAttachment[]>(`file/entity/${this.entityType()}/${this.entityId()}`).subscribe({
      next: (f) => this.files.set(f ?? []),
      error: () => this.files.set([]),
    });
  }

  onPick(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.files?.length) this.upload(Array.from(input.files));
    input.value = '';
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.dragging.set(false);
    if (e.dataTransfer?.files.length) this.upload(Array.from(e.dataTransfer.files));
  }

  upload(list: File[]): void {
    const fd = new FormData();
    list.slice(0, 10).forEach((f) => fd.append('Files', f, f.name));
    fd.append('EntityType', this.entityType());
    fd.append('EntityId', String(this.entityId()));
    this.uploading.set(true);
    this.api.upload<{ message?: string }>('file/upload-multiple', fd).subscribe({
      next: (r) => {
        this.uploading.set(false);
        this.toast.success(r?.message ?? this.i18n.t('common.saved'));
        this.load();
      },
      error: (err) => {
        this.uploading.set(false);
        this.toast.apiError(err);
      },
    });
  }

  download(f: FileAttachment): void {
    this.api.download(`file/${f.fileId}/download`).subscribe({
      next: (blob) => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = f.fileName;
        a.click();
        URL.revokeObjectURL(a.href);
      },
      error: () => window.open(this.url(f), '_blank'),
    });
  }

  async remove(f: FileAttachment): Promise<void> {
    if (!(await this.confirm.delete())) return;
    this.api.delete(`file/${f.fileId}`).subscribe({
      next: () => {
        this.toast.success(this.i18n.t('common.deleted'));
        this.files.update((l) => l.filter((x) => x.fileId !== f.fileId));
      },
      error: (e) => this.toast.apiError(e),
    });
  }

  url(f: FileAttachment): string {
    return environment.serverUrl + f.filePath;
  }

  isImage(f: FileAttachment): boolean {
    return /\.(jpe?g|png|gif|bmp|webp|svg)$/i.test(f.fileName) || f.fileType === 'Image';
  }

  icon(f: FileAttachment): string {
    if (this.isImage(f)) return 'bi-file-earmark-image';
    if (/\.pdf$/i.test(f.fileName)) return 'bi-file-earmark-pdf';
    if (/\.(xlsx?|csv)$/i.test(f.fileName)) return 'bi-file-earmark-spreadsheet';
    if (/\.docx?$/i.test(f.fileName)) return 'bi-file-earmark-word';
    return 'bi-file-earmark-text';
  }

  size(bytes: number): string {
    if (!bytes) return '0 B';
    const u = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(u.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    return `${(bytes / Math.pow(1024, i)).toFixed(i ? 1 : 0)} ${u[i]}`;
  }
}
