"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoleGuard } from "@/features/auth/components/role-guard";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmployeesTable } from "@/components/features/employees/employees-table";
import { EmployeeFormDialog } from "@/components/features/employees/employee-form-dialog";
import { useEmployees } from "@/features/employees/hooks/use-employees";
import { useAuthStore } from "@/features/auth/store/auth.store";
import type { Employee } from "@/features/employees/types/employees.types";

export default function EmployeesPage() {
  const { employees, pagination, filters, isLoading, updateFilters, create, update, deactivate } = useEmployees();
  const currentUser = useAuthStore((s) => s.user);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);

  function handleEdit(emp: Employee) { setEditing(emp); setDialogOpen(true); }
  function handleNew() { setEditing(null); setDialogOpen(true); }

  return (
    <RoleGuard role="ADMIN">
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Empleados</h1>
          <p className="text-sm text-muted-foreground">{pagination.total} empleados registrados</p>
        </div>
        {currentUser?.role === "ADMIN" && (
          <Button onClick={handleNew}><Plus className="mr-2 size-4" />Nuevo empleado</Button>
        )}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input placeholder="Buscar por nombre, email..." className="pl-9" value={filters.search ?? ""} onChange={(e) => updateFilters({ search: e.target.value })} />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
      ) : (
        <>
          <EmployeesTable
            employees={employees}
            currentUserId={currentUser?.id ?? ""}
            onEdit={handleEdit}
            onDeactivate={deactivate}
          />
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => updateFilters({ page: pagination.page - 1 })}>Anterior</Button>
              <span className="text-sm text-muted-foreground">Página {pagination.page} de {pagination.pages}</span>
              <Button variant="outline" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => updateFilters({ page: pagination.page + 1 })}>Siguiente</Button>
            </div>
          )}
        </>
      )}

      <EmployeeFormDialog open={dialogOpen} onOpenChange={setDialogOpen} employee={editing}
        onSubmit={async (data) => { editing ? await update(editing.id, data) : await create(data); }} />
    </div>
    </RoleGuard>
  );
}
