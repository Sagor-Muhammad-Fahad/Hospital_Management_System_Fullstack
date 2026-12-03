import { CommonModule } from '@angular/common';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Loader } from '../../../shared/components/loader/loader';
import { PageHeader } from '../../../shared/components/page-header/page-header';
import { PaginatePipe, Pagination } from '../../../shared/components/pagination/pagination';
import {
  MEDICINE_FORMS,
  Medicine,
  MedicineCategory,
  PharmacyService,
} from '../pharmacy.service';

@Component({
  selector: 'app-medicine-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, PageHeader, Pagination, PaginatePipe, Loader, EmptyState],
  template: `
    <app-page-header title="Medicine Inventory" subtitle="Manage stock, categories and medicine catalogue" icon="bi-capsule">
      <a routerLink="/pharmacy/prescriptions" class="btn btn-outline-info d-flex align-items-center gap-2">
        <i class="bi bi-prescription"></i><span>Prescriptions</span>
      </a>
      @if (canManage()) {
        <button class="btn btn-outline-primary d-flex align-items-center gap-2" (click)="openCategoryModal()">
          <i class="bi bi-tags"></i><span>Add Category</span>
        </button>
        <button class="btn btn-gradient d-flex align-items-center gap-2" (click)="openCreate()">
          <i class="bi bi-plus-circle-fill"></i><span>Add Medicine</span>
        </button>
      }
    </app-page-header>

    <!-- Filters -->
    <div class="hms-card mb-4 p-3">
      <div class="row g-3 align-items-center">
        <div class="col-md-4">
          <div class="input-group">
            <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search text-muted"></i></span>
            <input type="text" class="form-control border-start-0 ps-0" placeholder="Search medicine, generic, brand..."
              [value]="search()" (input)="onSearch($any($event.target).value)">
          </div>
        </div>
        <div class="col-md-3">
          <select class="form-select hms-input" [value]="catFilter()" (change)="catFilter.set(+$any($event.target).value); page.set(1)">
            <option [value]="0">All Categories</option>
            @for (c of categories(); track c.categoryId) {
              <option [value]="c.categoryId">{{ c.categoryName }}</option>
            }
          </select>
        </div>
        <div class="col-md-3">
          <div class="btn-group btn-group-sm" role="group">
            <button type="button" class="btn" [class.btn-primary]="!lowStockOnly()"
              [class.btn-outline-secondary]="lowStockOnly()" (click)="lowStockOnly.set(false)">All</button>
            <button type="button" class="btn" [class.btn-warning]="lowStockOnly()"
              [class.btn-outline-secondary]="!lowStockOnly()" (click)="lowStockOnly.set(true)">
              <i class="bi bi-exclamation-triangle me-1"></i>Low Stock
            </button>
          </div>
        </div>
        <div class="col-md-2 text-md-end"><small class="text-muted-2">{{ filtered().length }} items</small></div>
      </div>
    </div>

    <div class="hms-card">
      @if (loading()) {
        <app-loader [rows]="6" />
      } @else if (!filtered().length) {
        <app-empty-state icon="bi-capsule" title="No medicines found" text="Click 'Add Medicine' to build your pharmacy inventory." />
      } @else {
        <div class="table-responsive">
          <table class="table hms-table mb-0 align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Medicine / Brand</th>
                <th>Category</th>
                <th>Form & Strength</th>
                <th>Manufacturer</th>
                <th>Unit Price</th>
                <th>Stock</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (m of filtered() | paginate: page() : pageSize; track m.medicineId) {
                <tr [class.table-warning]="isLow(m)">
                  <td><code class="small">MED-{{ m.medicineId }}</code></td>
                  <td>
                    <div class="fw-semibold">{{ m.medicineName }}</div>
                    <div class="text-muted-2 small">{{ m.genericName || m.brandName || '—' }}</div>
                  </td>
                  <td><span class="badge bg-primary-subtle text-primary rounded-pill">{{ m.categoryName ?? '—' }}</span></td>
                  <td class="small">{{ formLabel(m.form) }} {{ m.strength ?? '' }}</td>
                  <td class="small text-muted-2">{{ m.manufacturer || '—' }}</td>
                  <td class="fw-medium">৳{{ m.unitPrice }}</td>
                  <td>
                    <span class="fw-bold" [class.text-danger]="isLow(m)" [class.text-success]="!isLow(m)">
                      {{ m.stockQuantity ?? 0 }}
                    </span>
                    @if (isLow(m)) { <i class="bi bi-exclamation-triangle text-warning ms-1" title="Low Stock"></i> }
                  </td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      @if (canManage()) {
                        <button class="btn btn-icon btn-sm btn-soft-success" (click)="openStock(m)" title="Add Stock Batch">
                          <i class="bi bi-boxes"></i>
                        </button>
                        <button class="btn btn-icon btn-sm btn-soft-primary" (click)="openEdit(m)" title="Edit">
                          <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-icon btn-sm btn-soft-danger" (click)="onDelete(m)" title="Delete">
                          <i class="bi bi-trash3"></i>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <app-pagination [total]="filtered().length" [pageSize]="pageSize" [(page)]="page" />
      }
    </div>

    <!-- Create/Edit Medicine Modal -->
    <div class="modal fade" #modalRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">{{ editing() ? 'Edit Medicine' : 'Add New Medicine' }}</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="form" (ngSubmit)="save()">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">Medicine Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="medicineName"
                    placeholder="e.g. Napa Extend" [class.is-invalid]="inv('medicineName')">
                  <div class="invalid-feedback">Medicine name is required.</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Generic Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="genericName"
                    placeholder="e.g. Paracetamol" [class.is-invalid]="inv('genericName')">
                  <div class="invalid-feedback">Generic name is required.</div>
                </div>

                <div class="col-md-4">
                  <label class="form-label fw-medium">Category <span class="text-danger">*</span></label>
                  <select class="form-select hms-input" formControlName="categoryId" [class.is-invalid]="inv('categoryId')">
                    <option [ngValue]="null" disabled>— Select Category —</option>
                    @for (c of categories(); track c.categoryId) {
                      <option [ngValue]="c.categoryId">{{ c.categoryName }}</option>
                    }
                  </select>
                  <div class="invalid-feedback">Category is required.</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Dosage Form</label>
                  <select class="form-select hms-input" formControlName="form">
                    @for (f of forms; track f.value) {
                      <option [ngValue]="f.value">{{ f.label }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Strength</label>
                  <input type="text" class="form-control hms-input" formControlName="strength" placeholder="e.g. 500mg / 665mg">
                </div>

                <div class="col-md-4">
                  <label class="form-label fw-medium">Brand Name</label>
                  <input type="text" class="form-control hms-input" formControlName="brandName" placeholder="e.g. Napa">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Manufacturer</label>
                  <input type="text" class="form-control hms-input" formControlName="manufacturer" placeholder="e.g. Beximco Pharma">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Drug Reg. No (DAR)</label>
                  <input type="text" class="form-control hms-input" formControlName="drugRegistrationNumber" placeholder="Optional">
                </div>

                <div class="col-md-4">
                  <label class="form-label fw-medium">Unit Price (৳) <span class="text-danger">*</span></label>
                  <input type="number" step="0.01" class="form-control hms-input" formControlName="unitPrice" min="0" [class.is-invalid]="inv('unitPrice')">
                </div>
                <div class="col-md-4">
                  <label class="form-label fw-medium">Units Per Strip</label>
                  <input type="number" class="form-control hms-input" formControlName="unitsPerStrip" min="1" placeholder="e.g. 10">
                </div>
                <div class="col-md-4 d-flex align-items-end">
                  <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" id="reqRx" formControlName="requiresPrescription">
                    <label class="form-check-label fw-medium" for="reqRx">Requires Prescription</label>
                  </div>
                </div>

                @if (!editing()) {
                  <div class="col-12 mt-3 pt-3 border-top">
                    <h6 class="fw-semibold text-primary mb-2"><i class="bi bi-boxes me-1"></i>Initial Stock Batch (Optional)</h6>
                  </div>
                  <div class="col-md-4">
                    <label class="form-label fw-medium">Initial Stock Qty</label>
                    <input type="number" class="form-control hms-input" formControlName="initialStock" min="0">
                  </div>
                  <div class="col-md-4">
                    <label class="form-label fw-medium">Batch Number</label>
                    <input type="text" class="form-control hms-input" formControlName="batchNumber">
                  </div>
                  <div class="col-md-4">
                    <label class="form-label fw-medium">Expiry Date</label>
                    <input type="date" class="form-control hms-input" formControlName="expiryDate">
                  </div>
                }
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Stock Batch Modal -->
    <div class="modal fade" #stockRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Add Stock Batch</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <p class="text-muted-2 small mb-3">
              <strong>{{ stockMed()?.medicineName }}</strong> — Current Stock: <strong>{{ stockMed()?.stockQuantity ?? 0 }}</strong>
            </p>
            <form [formGroup]="stockForm" (ngSubmit)="saveStock()">
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label fw-medium">Batch Number <span class="text-danger">*</span></label>
                  <input type="text" class="form-control hms-input" formControlName="batchNumber">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Quantity to Add <span class="text-danger">*</span></label>
                  <input type="number" class="form-control hms-input" formControlName="quantityInStock" min="1">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Expiry Date <span class="text-danger">*</span></label>
                  <input type="date" class="form-control hms-input" formControlName="expiryDate">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Reorder Level</label>
                  <input type="number" class="form-control hms-input" formControlName="reorderLevel" min="1">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Purchase Price (৳)</label>
                  <input type="number" step="0.01" class="form-control hms-input" formControlName="purchasePrice" min="0">
                </div>
                <div class="col-md-6">
                  <label class="form-label fw-medium">Supplier Name</label>
                  <input type="text" class="form-control hms-input" formControlName="supplierName" placeholder="Optional">
                </div>
              </div>
              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">
                  @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> } Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Category Modal -->
    <div class="modal fade" #catRef tabindex="-1" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-sm">
        <div class="modal-content border-0 shadow-lg">
          <div class="modal-header">
            <h5 class="modal-title fw-bold">Add Medicine Category</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body p-4">
            <form [formGroup]="catForm" (ngSubmit)="saveCategory()">
              <div class="mb-3">
                <label class="form-label fw-medium">Category Name <span class="text-danger">*</span></label>
                <input type="text" class="form-control hms-input" formControlName="categoryName" placeholder="e.g. Antibiotic">
              </div>
              <div class="mb-3">
                <label class="form-label fw-medium">Description</label>
                <textarea class="form-control hms-input" formControlName="description" rows="2"></textarea>
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-gradient" [disabled]="saving()">Save</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MedicineList implements OnInit {
  private svc = inject(PharmacyService);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  private fb = inject(FormBuilder);

  @ViewChild('modalRef') modalRef!: ElementRef;
  @ViewChild('stockRef') stockRef!: ElementRef;
  @ViewChild('catRef') catRef!: ElementRef;

  medicines = signal<Medicine[]>([]);
  categories = signal<MedicineCategory[]>([]);
  loading = signal(true);
  saving = signal(false);
  search = signal('');
  catFilter = signal(0);
  lowStockOnly = signal(false);
  page = signal(1);
  pageSize = 10;
  editing = signal<Medicine | null>(null);
  stockMed = signal<Medicine | null>(null);
  forms = MEDICINE_FORMS;

  canManage = computed(() => this.auth.hasRole('Admin', 'Pharmacist'));

  filtered = computed(() => {
    const t = this.search().toLowerCase();
    const cf = this.catFilter();
    const lo = this.lowStockOnly();
    return this.medicines().filter(m =>
      (!t || `${m.medicineName} ${m.brandName ?? ''} ${m.genericName ?? ''} ${m.categoryName ?? ''}`.toLowerCase().includes(t)) &&
      (!cf || m.categoryId === cf) &&
      (!lo || this.isLow(m))
    );
  });

  isLow(m: Medicine) { return (m.stockQuantity ?? 0) <= (m.reorderLevel ?? 10); }

  formLabel(f: string | number | null | undefined): string {
    if (f === null || f === undefined) return '';
    if (typeof f === 'string' && isNaN(Number(f))) return f;
    return MEDICINE_FORMS.find(x => x.value === Number(f))?.label ?? String(f);
  }

  private parseForm(f: string | number | null | undefined): number {
    if (f === null || f === undefined) return 0;
    if (typeof f === 'number') return f;
    const byName = MEDICINE_FORMS.find(x => x.label.toLowerCase() === f.toLowerCase());
    return byName ? byName.value : (Number(f) || 0);
  }

  form = this.fb.group({
    medicineName: ['', Validators.required],
    genericName: ['', Validators.required],
    brandName: [''],
    categoryId: [null as number | null, Validators.required],
    form: [0],
    strength: ['500mg'],
    manufacturer: [''],
    drugRegistrationNumber: [''],
    unitPrice: [10, [Validators.required, Validators.min(0)]],
    unitsPerStrip: [10 as number | null],
    requiresPrescription: [true],
    initialStock: [100],
    batchNumber: ['BATCH-01'],
    expiryDate: [''],
  });

  stockForm = this.fb.group({
    batchNumber: ['', Validators.required],
    quantityInStock: [50, [Validators.required, Validators.min(1)]],
    expiryDate: ['', Validators.required],
    reorderLevel: [10, [Validators.required, Validators.min(1)]],
    purchasePrice: [null as number | null],
    supplierName: [''],
  });

  catForm = this.fb.group({
    categoryName: ['', Validators.required],
    description: [''],
  });

  ngOnInit() {
    this.load();
    this.loadCategories();
  }

  load() {
    this.loading.set(true);
    this.svc.getMedicines().subscribe({
      next: (m) => { this.medicines.set(m ?? []); this.loading.set(false); },
      error: (e) => { this.toast.apiError(e); this.loading.set(false); },
    });
  }

  loadCategories() {
    this.svc.getCategories().subscribe({
      next: (c) => this.categories.set(c ?? []),
      error: () => {},
    });
  }

  onSearch(v: string) { this.search.set(v); this.page.set(1); }
  inv(c: string) { const f = this.form.get(c); return f?.invalid && (f.touched || f.dirty); }

  openCreate() {
    this.editing.set(null);
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 2);
    this.form.reset({
      medicineName: '',
      genericName: '',
      brandName: '',
      categoryId: this.categories()[0]?.categoryId ?? null,
      form: 0,
      strength: '500mg',
      manufacturer: '',
      drugRegistrationNumber: '',
      unitPrice: 10,
      unitsPerStrip: 10,
      requiresPrescription: false,
      initialStock: 100,
      batchNumber: 'B-' + Math.floor(1000 + Math.random() * 9000),
      expiryDate: nextYear.toISOString().split('T')[0],
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  openEdit(m: Medicine) {
    this.editing.set(m);
    this.form.patchValue({
      medicineName: m.medicineName,
      genericName: m.genericName ?? '',
      brandName: m.brandName ?? '',
      categoryId: m.categoryId,
      form: this.parseForm(m.form),
      strength: m.strength ?? '',
      manufacturer: m.manufacturer ?? '',
      drugRegistrationNumber: m.drugRegistrationNumber ?? '',
      unitPrice: m.unitPrice,
      unitsPerStrip: m.unitsPerStrip ?? 10,
      requiresPrescription: m.requiresPrescription ?? false,
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).show();
  }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const v = this.form.getRawValue();
    const dto = {
      medicineName: v.medicineName!,
      genericName: v.genericName || null,
      brandName: v.brandName || v.medicineName || null,
      manufacturer: v.manufacturer || null,
      categoryId: Number(v.categoryId),
      strength: v.strength || null,
      form: v.form !== null ? Number(v.form) : 0,
      unitPrice: Number(v.unitPrice ?? 0),
      unitsPerStrip: v.unitsPerStrip ? Number(v.unitsPerStrip) : null,
      requiresPrescription: !!v.requiresPrescription,
      drugRegistrationNumber: v.drugRegistrationNumber || null,
      isActive: true,
    };

    if (this.editing()) {
      this.svc.updateMedicine(this.editing()!.medicineId, dto).subscribe({
        next: () => {
          this.toast.success('Medicine updated.');
          this.saving.set(false);
          (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
          this.load();
        },
        error: (e) => { this.toast.apiError(e); this.saving.set(false); },
      });
    } else {
      this.svc.createMedicine(dto).subscribe({
        next: (res) => {
          const medId = res?.medicineId;
          const initQty = Number(v.initialStock ?? 0);
          if (medId && initQty > 0) {
            const nextYear = new Date();
            nextYear.setFullYear(nextYear.getFullYear() + 2);
            this.svc.addStock({
              medicineId: medId,
              batchNumber: v.batchNumber || ('B-' + Date.now().toString().slice(-5)),
              quantityInStock: initQty,
              purchasePrice: Number(v.unitPrice ?? 0) * 0.8,
              expiryDate: v.expiryDate || nextYear.toISOString().split('T')[0],
              reorderLevel: 10,
            }).subscribe({
              next: () => {
                this.toast.success('Medicine and initial stock created.');
                this.saving.set(false);
                (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
                this.load();
              },
              error: () => {
                this.toast.success('Medicine created.');
                this.saving.set(false);
                (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
                this.load();
              },
            });
          } else {
            this.toast.success('Medicine created.');
            this.saving.set(false);
            (window as any).bootstrap.Modal.getOrCreateInstance(this.modalRef.nativeElement).hide();
            this.load();
          }
        },
        error: (e) => { this.toast.apiError(e); this.saving.set(false); },
      });
    }
  }

  openStock(m: Medicine) {
    this.stockMed.set(m);
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 2);
    this.stockForm.reset({
      batchNumber: 'B-' + Math.floor(1000 + Math.random() * 9000),
      quantityInStock: 50,
      expiryDate: nextYear.toISOString().split('T')[0],
      reorderLevel: m.reorderLevel ?? 10,
      purchasePrice: m.unitPrice,
      supplierName: m.manufacturer ?? '',
    });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.stockRef.nativeElement).show();
  }

  saveStock() {
    if (!this.stockMed() || this.stockForm.invalid) return;
    this.saving.set(true);
    const v = this.stockForm.getRawValue();
    this.svc.addStock({
      medicineId: this.stockMed()!.medicineId,
      batchNumber: v.batchNumber!,
      quantityInStock: Number(v.quantityInStock),
      expiryDate: v.expiryDate!,
      reorderLevel: Number(v.reorderLevel ?? 10),
      purchasePrice: v.purchasePrice !== null ? Number(v.purchasePrice) : null,
      supplierName: v.supplierName || null,
    }).subscribe({
      next: () => {
        this.toast.success('Stock batch added.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.stockRef.nativeElement).hide();
        this.load();
      },
      error: (e) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  openCategoryModal() {
    this.catForm.reset({ categoryName: '', description: '' });
    (window as any).bootstrap.Modal.getOrCreateInstance(this.catRef.nativeElement).show();
  }

  saveCategory() {
    if (this.catForm.invalid) return;
    this.saving.set(true);
    const v = this.catForm.getRawValue();
    this.svc.createCategory({
      categoryName: v.categoryName!,
      description: v.description || undefined,
    }).subscribe({
      next: () => {
        this.toast.success('Category added.');
        this.saving.set(false);
        (window as any).bootstrap.Modal.getOrCreateInstance(this.catRef.nativeElement).hide();
        this.loadCategories();
      },
      error: (e) => { this.toast.apiError(e); this.saving.set(false); },
    });
  }

  onDelete(m: Medicine) {
    this.confirm.delete(`Delete ${m.medicineName}?`).then(ok => {
      if (!ok) return;
      this.svc.deleteMedicine(m.medicineId).subscribe({
        next: () => { this.toast.success('Medicine deleted.'); this.load(); },
        error: (e) => this.toast.apiError(e),
      });
    });
  }
}
