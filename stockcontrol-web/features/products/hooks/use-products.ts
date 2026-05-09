"use client";

import { useCallback, useEffect, useState } from "react";
import { productsService } from "../services/products.service";
import type { Product, ProductFormData, ProductFilters } from "../types/products.types";
import { toast } from "sonner";

export function useProducts(initialFilters: ProductFilters = {}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState<ProductFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProducts = useCallback(async (f: ProductFilters = filters) => {
    setIsLoading(true);
    try {
      const res = await productsService.getAll(f);
      setProducts(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error("Error al cargar productos");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchProducts(filters);
  }, [filters, fetchProducts]);

  function updateFilters(next: Partial<ProductFilters>) {
    setFilters((prev) => ({ ...prev, ...next, page: next.page ?? 1 }));
  }

  async function create(data: ProductFormData) {
    const res = await productsService.create(data);
    toast.success("Producto creado");
    await fetchProducts();
    return res.data;
  }

  async function update(id: string, data: Partial<ProductFormData>) {
    const res = await productsService.update(id, data);
    toast.success("Producto actualizado");
    await fetchProducts();
    return res.data;
  }

  async function remove(id: string) {
    await productsService.delete(id);
    toast.success("Producto eliminado");
    await fetchProducts();
  }

  return { products, pagination, filters, isLoading, updateFilters, create, update, remove };
}
