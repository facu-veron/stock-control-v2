"use client";

import { useCallback, useEffect, useState } from "react";
import { categoriesService } from "../services/categories.service";
import type { Category, CategoryFormData } from "../types/categories.types";
import { toast } from "sonner";

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await categoriesService.getAll();
      setCategories(res.data);
    } catch {
      toast.error("Error al cargar categorías");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  async function create(data: CategoryFormData) {
    const res = await categoriesService.create(data);
    setCategories((prev) => [...prev, res.data]);
    toast.success("Categoría creada");
    return res.data;
  }

  async function update(id: string, data: Partial<CategoryFormData>) {
    const res = await categoriesService.update(id, data);
    setCategories((prev) => prev.map((c) => (c.id === id ? res.data : c)));
    toast.success("Categoría actualizada");
    return res.data;
  }

  async function remove(id: string) {
    await categoriesService.delete(id);
    setCategories((prev) => prev.filter((c) => c.id !== id));
    toast.success("Categoría eliminada");
  }

  return { categories, isLoading, create, update, remove, refetch: fetchCategories };
}
