"use client";

import { useCallback, useEffect, useState } from "react";
import { salesService } from "../services/sales.service";
import type { Sale, SaleFilters } from "../types/sales.types";
import { toast } from "sonner";

export function useSales(initialFilters: SaleFilters = {}) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState<SaleFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSales = useCallback(async (f: SaleFilters = filters) => {
    setIsLoading(true);
    try {
      const res = await salesService.getAll(f);
      setSales(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error("Error al cargar ventas");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchSales(filters);
  }, [filters, fetchSales]);

  function updateFilters(next: Partial<SaleFilters>) {
    setFilters((prev) => ({ ...prev, ...next, page: next.page ?? 1 }));
  }

  return { sales, pagination, filters, isLoading, updateFilters };
}
