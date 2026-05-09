import { http, qs } from "@/shared/api/http-client";
import type { PaginatedResponse, SingleResponse } from "@/shared/types/api.types";
import type { Product, ProductFormData, ProductFilters } from "../types/products.types";

export const productsService = {
  getAll: (filters: ProductFilters = {}) =>
    http.get<PaginatedResponse<Product>>(`/products${qs(filters)}`),

  getById: (id: string) =>
    http.get<SingleResponse<Product>>(`/products/${id}`),

  create: (data: ProductFormData) =>
    http.post<SingleResponse<Product>>("/products", data),

  update: (id: string, data: Partial<ProductFormData>) =>
    http.put<SingleResponse<Product>>(`/products/${id}`, data),

  delete: (id: string) =>
    http.delete<{ success: boolean }>(`/products/${id}`),
};
