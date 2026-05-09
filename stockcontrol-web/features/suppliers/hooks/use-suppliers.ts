"use client";

import { useCallback, useEffect, useState } from "react";
import { suppliersService } from "../services/suppliers.service";
import type { Supplier, SupplierFormData, SupplierFilters } from "../types/suppliers.types";
import { toast } from "sonner";
import { ApiError } from "@/shared/api/http-client";

export function useSuppliers(initialFilters: SupplierFilters = {}) {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState<SupplierFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSuppliers = useCallback(async (f: SupplierFilters = filters) => {
    setIsLoading(true);
    try {
      const res = await suppliersService.getAll(f);
      setSuppliers(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error("Error al cargar proveedores");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchSuppliers(filters);
  }, [filters, fetchSuppliers]);

  function updateFilters(next: Partial<SupplierFilters>) {
    setFilters((prev) => ({ ...prev, ...next, page: next.page ?? 1 }));
  }

  async function create(data: SupplierFormData) {
    const res = await suppliersService.create(data);
    toast.success("Proveedor creado");
    await fetchSuppliers();
    return res.data;
  }

  async function update(id: string, data: Partial<SupplierFormData>) {
    const res = await suppliersService.update(id, data);
    toast.success("Proveedor actualizado");
    await fetchSuppliers();
    return res.data;
  }

  async function remove(id: string) {
    try {
      await suppliersService.delete(id);
      toast.success("Proveedor eliminado");
      await fetchSuppliers();
    } catch (err) {
      if (err instanceof ApiError && err.code === "SUPPLIER_HAS_PRODUCTS") {
        toast.error("No se puede eliminar: el proveedor tiene productos asociados");
      } else {
        toast.error("Error al eliminar proveedor");
      }
    }
  }

  return { suppliers, pagination, filters, isLoading, updateFilters, create, update, remove };
}
