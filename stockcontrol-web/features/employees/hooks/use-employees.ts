"use client";

import { useCallback, useEffect, useState } from "react";
import { employeesService } from "../services/employees.service";
import type { Employee, EmployeeFormData, EmployeeFilters } from "../types/employees.types";
import { toast } from "sonner";

export function useEmployees(initialFilters: EmployeeFilters = {}) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, pages: 0 });
  const [filters, setFilters] = useState<EmployeeFilters>(initialFilters);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEmployees = useCallback(async (f: EmployeeFilters = filters) => {
    setIsLoading(true);
    try {
      const res = await employeesService.getAll(f);
      setEmployees(res.data);
      setPagination(res.pagination);
    } catch {
      toast.error("Error al cargar empleados");
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEmployees(filters);
  }, [filters, fetchEmployees]);

  function updateFilters(next: Partial<EmployeeFilters>) {
    setFilters((prev) => ({ ...prev, ...next, page: next.page ?? 1 }));
  }

  async function create(data: EmployeeFormData) {
    const res = await employeesService.create(data);
    toast.success("Empleado creado");
    await fetchEmployees();
    return res.data;
  }

  async function update(id: string, data: Partial<EmployeeFormData>) {
    const res = await employeesService.update(id, data);
    toast.success("Empleado actualizado");
    await fetchEmployees();
    return res.data;
  }

  async function deactivate(id: string) {
    await employeesService.deactivate(id);
    toast.success("Empleado desactivado");
    await fetchEmployees();
  }

  return { employees, pagination, filters, isLoading, updateFilters, create, update, deactivate };
}
