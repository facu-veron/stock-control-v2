export interface Product {
  id: string;
  name: string;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  price: number;
  cost: number | null;
  stock: number;
  minStock: number;
  maxStock: number | null;
  unit: string;
  brand: string | null;
  ivaRate: number | null;
  active: boolean;
  image: string | null;
  trackInventory: boolean;
  categoryId: string;
  category: { id: string; name: string };
  supplierId: string | null;
  supplier: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormData {
  name: string;
  categoryId: string;
  price: number;
  sku?: string;
  barcode?: string;
  description?: string;
  cost?: number;
  stock?: number;
  minStock?: number;
  maxStock?: number;
  supplierId?: string;
  ivaRate?: number;
  brand?: string;
  unit?: string;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  active?: boolean;
}
