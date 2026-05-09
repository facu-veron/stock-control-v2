import { http, qs } from "@/shared/api/http-client";
import type { PaginatedResponse, SingleResponse } from "@/shared/types/api.types";
import type { Sale, SaleFilters, CreateSaleInput } from "../types/sales.types";

export const salesService = {
  getAll: (filters: SaleFilters = {}) =>
    http.get<PaginatedResponse<Sale>>(`/sales${qs(filters)}`),

  getById: (id: string) =>
    http.get<SingleResponse<Sale>>(`/sales/${id}`),

  create: (data: CreateSaleInput) =>
    http.post<SingleResponse<Sale>>("/sales", data),
};
