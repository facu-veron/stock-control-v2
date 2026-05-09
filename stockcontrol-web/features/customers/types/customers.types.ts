export type DocumentType = "DNI" | "CUIT" | "CUIL" | "PASAPORTE";
export type TaxStatus = "RESPONSABLE_INSCRIPTO" | "MONOTRIBUTO" | "EXENTO" | "CONSUMIDOR_FINAL";

export interface Customer {
  id: string;
  name: string;
  documentType: DocumentType;
  documentNumber: string;
  taxStatus: TaxStatus;
  email: string | null;
  phoneNumber: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string;
  taxId: string | null;
  creditLimit: number | null;
  paymentTerms: number;
  discount: number | null;
  active: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerFormData {
  name: string;
  documentType: DocumentType;
  documentNumber: string;
  taxStatus: TaxStatus;
  email?: string;
  phoneNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  taxId?: string;
  notes?: string;
}

export interface CustomerFilters {
  page?: number;
  limit?: number;
  search?: string;
  active?: boolean;
}

export const TAX_STATUS_LABELS: Record<TaxStatus, string> = {
  RESPONSABLE_INSCRIPTO: "Responsable Inscripto",
  MONOTRIBUTO: "Monotributo",
  EXENTO: "Exento",
  CONSUMIDOR_FINAL: "Consumidor Final",
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  DNI: "DNI",
  CUIT: "CUIT",
  CUIL: "CUIL",
  PASAPORTE: "Pasaporte",
};
