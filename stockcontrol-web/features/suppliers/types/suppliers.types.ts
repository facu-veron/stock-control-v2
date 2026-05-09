export interface SupplierContact {
  id: string;
  name: string;
  position: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  isPrimary: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  description: string | null;
  contact: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxId: string | null;
  contacts: SupplierContact[];
  _count: { products: number };
  createdAt: string;
  updatedAt: string;
}

export interface SupplierFormData {
  name: string;
  description?: string;
  contact?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
}

export interface SupplierFilters {
  page?: number;
  limit?: number;
  search?: string;
}
