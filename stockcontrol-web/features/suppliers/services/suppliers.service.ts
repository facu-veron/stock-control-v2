import { http, qs } from "@/shared/api/http-client";
import type { PaginatedResponse, SingleResponse } from "@/shared/types/api.types";
import type { Supplier, SupplierFormData, SupplierFilters } from "../types/suppliers.types";

export const suppliersService = {
  getAll: (filters: SupplierFilters = {}) =>
    http.get<PaginatedResponse<Supplier>>(`/suppliers${qs(filters)}`),

  getById: (id: string) =>
    http.get<SingleResponse<Supplier>>(`/suppliers/${id}`),

  create: (data: SupplierFormData) =>
    http.post<SingleResponse<Supplier>>("/suppliers", data),

  update: (id: string, data: Partial<SupplierFormData>) =>
    http.put<SingleResponse<Supplier>>(`/suppliers/${id}`, data),

  delete: (id: string) =>
    http.delete<{ success: boolean }>(`/suppliers/${id}`),
};
