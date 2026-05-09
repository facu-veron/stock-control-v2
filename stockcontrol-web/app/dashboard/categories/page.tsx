"use client";
//Hola

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoriesTable } from "@/components/features/categories/categories-table";
import { CategoryFormDialog } from "@/components/features/categories/category-form-dialog";
import { useCategories } from "@/features/categories/hooks/use-categories";
import type { Category } from "@/features/categories/types/categories.types";

export default function CategoriesPage() {
  const { categories, isLoading, create, update, remove } = useCategories();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  function handleEdit(cat: Category) {
    setEditing(cat);
    setDialogOpen(true);
  }

  function handleNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categorías</h1>
          <p className="text-sm text-muted-foreground">
            Organizá tus productos por categorías
          </p>
        </div>
        <Button onClick={handleNew}>
          <Plus className="mr-2 size-4" />
          Nueva categoría
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <CategoriesTable
          categories={categories}
          onEdit={handleEdit}
          onDelete={remove}
        />
      )}{/* hola aa */}

      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editing}
        onSubmit={async (data) => {
          if (editing) {
            await update(editing.id, data);
          } else {
            await create(data);
          }
        }}
      />
    </div>
  );
}
