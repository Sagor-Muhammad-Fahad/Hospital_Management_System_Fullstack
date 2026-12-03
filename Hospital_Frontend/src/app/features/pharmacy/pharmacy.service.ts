import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../core/services/api.service';

export interface MedicineCategory {
  categoryId: number;
  categoryName: string;
  description?: string;
}

export interface Medicine {
  medicineId: number;
  medicineName: string;
  brandName?: string;
  genericName?: string;
  categoryId: number;
  categoryName?: string;
  manufacturer?: string;
  form?: string | number | null;
  strength?: string;
  unitPrice: number;
  unitsPerStrip?: number | null;
  requiresPrescription?: boolean;
  drugRegistrationNumber?: string;
  stockQuantity?: number;
  reorderLevel?: number;
  isActive: boolean;
}

export interface CreateMedicineDto {
  medicineName: string;
  genericName?: string | null;
  brandName?: string | null;
  manufacturer?: string | null;
  categoryId: number;
  strength?: string | null;
  form?: number | null;
  unitPrice: number;
  unitsPerStrip?: number | null;
  requiresPrescription: boolean;
  drugRegistrationNumber?: string | null;
}

export interface UpdateMedicineDto extends CreateMedicineDto {
  isActive: boolean;
}

export interface CreateStockDto {
  medicineId: number;
  batchNumber: string;
  quantityInStock: number;
  purchasePrice?: number | null;
  expiryDate: string;
  manufactureDate?: string | null;
  supplierName?: string | null;
  reorderLevel: number;
}

export interface Prescription {
  prescriptionId: number;
  prescriptionCode: string;
  patientId: number;
  patientName?: string;
  patientCode?: string;
  patient?: {
    patientId?: number;
    patientCode?: string;
    firstName?: string;
    lastName?: string;
  };
  doctorId: number;
  doctorName?: string;
  doctorCode?: string;
  doctor?: {
    doctorId?: number;
    doctorCode?: string;
    firstName?: string;
    lastName?: string;
  };
  medicalRecordId?: number;
  prescriptionDate: string;
  adviceNotes?: string;
  followUpDate?: string;
  isDispensed?: boolean;
  status?: string | number;
  items?: PrescriptionItem[];
}

export interface PrescriptionItem {
  prescriptionItemId?: number;
  prescriptionId?: number;
  medicineId: number;
  medicineName?: string;
  quantity: number;
  dosageInstruction?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
}

export const MEDICINE_FORMS: { value: number; label: string }[] = [
  { value: 0, label: 'Tablet' },
  { value: 1, label: 'Capsule' },
  { value: 2, label: 'Syrup' },
  { value: 3, label: 'Injection' },
  { value: 4, label: 'Ointment' },
  { value: 5, label: 'Drop' },
  { value: 6, label: 'Inhaler' },
  { value: 7, label: 'Other' },
];

@Injectable({ providedIn: 'root' })
export class PharmacyService {
  private api = inject(ApiService);

  // Categories
  getCategories(): Observable<MedicineCategory[]> {
    return this.api.get<MedicineCategory[]>('pharmacy/categories');
  }
  createCategory(dto: { categoryName: string; description?: string }): Observable<any> {
    return this.api.post('pharmacy/categories', dto);
  }

  // Medicines
  getMedicines(): Observable<Medicine[]> {
    return this.api.get<Medicine[]>('pharmacy/medicines');
  }
  getMedicineById(id: number): Observable<Medicine> {
    return this.api.get<Medicine>(`pharmacy/medicines/${id}`);
  }
  searchMedicines(term: string): Observable<Medicine[]> {
    return this.api.get<Medicine[]>('pharmacy/medicines/search', { term });
  }
  createMedicine(dto: CreateMedicineDto): Observable<any> {
    return this.api.post('pharmacy/medicines', dto);
  }
  updateMedicine(id: number, dto: UpdateMedicineDto): Observable<any> {
    return this.api.put(`pharmacy/medicines/${id}`, dto);
  }
  deleteMedicine(id: number): Observable<any> {
    return this.api.delete(`pharmacy/medicines/${id}`);
  }

  // Stock
  getStockByMedicine(medicineId: number): Observable<any[]> {
    return this.api.get<any[]>(`pharmacy/stock/${medicineId}`);
  }
  getLowStock(): Observable<any[]> {
    return this.api.get<any[]>('pharmacy/stock/low');
  }
  addStock(dto: CreateStockDto): Observable<any> {
    return this.api.post('pharmacy/stock', dto);
  }

  // Prescriptions (via MedicalRecordController)
  getPrescriptions(): Observable<Prescription[]> {
    return this.api.get<Prescription[]>('medicalrecord/prescription/undispensed');
  }
  getPrescriptionById(id: number): Observable<any> {
    return this.api.get<any>(`medicalrecord/prescription/${id}`);
  }
  dispensePrescription(id: number): Observable<any> {
    return this.api.put(`medicalrecord/prescription/${id}/dispense`, {});
  }
}
