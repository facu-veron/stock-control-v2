"use client";

import { useCallback, useEffect, useState } from "react";
import { customersService } from "../services/customers.service";
import type { Customer, CustomerFormData, CustomerFilters } from "../types/customers.types";
import { toast } from "sonner";

export function useCustomers(initialFilters: CustomerFilters = {}) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState<CustomerFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCustomers = useCallback(async (f: CustomerFilters = filters) => {
    setIsLoading(true);
    try {
      const res = await customersService.getAll(f);
      setCustomers(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error("Error al cargar clientes");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchCustomers(filters);
  }, [filters, fetchCustomers]);

  function updateFilters(next: Partial<CustomerFilters>) {
    setFilters((prev) => ({ ...prev, ...next, page: next.page ?? 1 }));
  }

  async function create(data: CustomerFormData) {
    const res = await customersService.create(data);
    toast.success("Cliente creado");
    await fetchCustomers();
    return res.data;
  }

  async function update(id: string, data: Partial<CustomerFormData>) {
    const res = await customersService.update(id, data);
    toast.success("Cliente actualizado");
    await fetchCustomers();
    return res.data;
  }

  return { customers, pagination, filters, isLoading, updateFilters, create, update };
}
