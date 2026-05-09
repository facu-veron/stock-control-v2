import { http, qs } from "@/shared/api/http-client";
import type { PaginatedResponse, SingleResponse } from "@/shared/types/api.types";
import type { Employee, EmployeeFormData, EmployeeFilters } from "../types/employees.types";

export const employeesService = {
  getAll: (filters: EmployeeFilters = {}) =>
    http.get<PaginatedResponse<Employee>>(`/employees${qs(filters)}`),

  getById: (id: string) =>
    http.get<SingleResponse<Employee>>(`/employees/${id}`),

  create: (data: EmployeeFormData) =>
    http.post<SingleResponse<Employee>>("/employees", data),

  update: (id: string, data: Partial<EmployeeFormData>) =>
    http.put<SingleResponse<Employee>>(`/employees/${id}`, data),

  deactivate: (id: string) =>
    http.patch<SingleResponse<Employee>>(`/employees/${id}/deactivate`, {}),
};
