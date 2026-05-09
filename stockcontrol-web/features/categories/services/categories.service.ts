import { http } from "@/shared/api/http-client";
import type { SingleResponse } from "@/shared/types/api.types";
import type { Category, CategoryFormData } from "../types/categories.types";

export const categoriesService = {
  getAll: () =>
    http.get<{ success: boolean; data: Category[] }>("/categories"),

  getById: (id: string) =>
    http.get<SingleResponse<Category>>(`/categories/${id}`),

  create: (data: CategoryFormData) =>
    http.post<SingleResponse<Category>>("/categories", data),

  update: (id: string, data: Partial<CategoryFormData>) =>
    http.put<SingleResponse<Category>>(`/categories/${id}`, data),

  delete: (id: string) =>
    http.delete<{ success: boolean }>(`/categories/${id}`),
};
