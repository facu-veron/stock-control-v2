import { http, qs } from "@/shared/api/http-client";
import type { PaginatedResponse, SingleResponse } from "@/shared/types/api.types";
import type { Customer, CustomerFormData, CustomerFilters } from "../types/customers.types";

export const customersService = {
  getAll: (filters: CustomerFilters = {}) =>
    http.get<PaginatedResponse<Customer>>(`/customers${qs(filters)}`),

  getById: (id: string) =>
    http.get<SingleResponse<Customer>>(`/customers/${id}`),

  create: (data: CustomerFormData) =>
    http.post<SingleResponse<Customer>>("/customers", data),

  update: (id: string, data: Partial<CustomerFormData>) =>
    http.put<SingleResponse<Customer>>(`/customers/${id}`, data),
};
