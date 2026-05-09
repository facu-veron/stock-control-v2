"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { SuppliersTable } from "@/components/features/suppliers/suppliers-table";
import { SupplierFormDialog } from "@/components/features/suppliers/supplier-form-dialog";
import { useSuppliers } from "@/features/suppliers/hooks/use-suppliers";
import type { Supplier } from "@/features/suppliers/types/suppliers.types";

export default function SuppliersPage() {
  const { suppliers, pagination, filters, isLoading, updateFilters, create, update, remove } = useSuppliers();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  function handleEdit(supplier: Supplier) { setEditing(supplier); setDialogOpen(true); }
  function handleNew() { setEditing(null); setDialogOpen(true); }

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Proveedores</h1>
          <p className="text-sm text-muted-foreground">{pagination.total} proveedores registrados</p>
        </div>
        <Button onClick={handleNew}><Plus className="mr-2 size-4" />Nuevo proveedor</Button>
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
          <SuppliersTable suppliers={suppliers} onEdit={handleEdit} onDelete={remove} />
          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={pagination.page <= 1} onClick={() => updateFilters({ page: pagination.page - 1 })}>Anterior</Button>
              <span className="text-sm text-muted-foreground">Página {pagination.page} de {pagination.pages}</span>
              <Button variant="outline" size="sm" disabled={pagination.page >= pagination.pages} onClick={() => updateFilters({ page: pagination.page + 1 })}>Siguiente</Button>
            </div>
          )}
        </>
      )}

      <SupplierFormDialog open={dialogOpen} onOpenChange={setDialogOpen} supplier={editing}
        onSubmit={async (data) => { editing ? await update(editing.id, data) : await create(data); }} />
    </div>
  );
}
