"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { Product } from "@/features/products/types/products.types";
import type { Category } from "@/features/categories/types/categories.types";

const productSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  categoryId: z.string().min(1, "La categoría es requerida"),
  price: z.number().min(0, "El precio debe ser positivo"),
  cost: z.number().min(0).optional(),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  stock: z.number().min(0).optional(),
  minStock: z.number().min(0).optional(),
  brand: z.string().optional(),
  unit: z.string().optional(),
  supplierId: z.string().optional(),
});

type FormValues = z.infer<typeof productSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  categories: Category[];
  onSubmit: (data: FormValues) => Promise<void>;
}

export function ProductFormDialog({ open, onOpenChange, product, categories, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: standardSchemaResolver(productSchema),
  });

  useEffect(() => {
    if (open) {
      reset({
        name: product?.name ?? "",
        categoryId: product?.categoryId ?? "",
        price: product?.price ?? 0,
        cost: product?.cost ?? undefined,
        sku: product?.sku ?? "",
        barcode: product?.barcode ?? "",
        description: product?.description ?? "",
        stock: product?.stock ?? 0,
        minStock: product?.minStock ?? 0,
        brand: product?.brand ?? "",
        unit: product?.unit ?? "unidad",
        supplierId: product?.supplierId ?? "",
      });
    }
  }, [open, product, reset]);

  async function handle(data: FormValues) {
    const cleaned = { ...data, supplierId: data.supplierId || undefined };
    await onSubmit(cleaned);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Editar producto" : "Nuevo producto"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(handle)}>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="name">Nombre *</FieldLabel>
                <Input id="name" {...register("name")} />
                {errors.name && <FieldError>{errors.name.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="categoryId">Categoría *</FieldLabel>
                <select
                  id="categoryId"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  {...register("categoryId")}
                >
                  <option value="">Seleccionar...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {errors.categoryId && <FieldError>{errors.categoryId.message}</FieldError>}
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="price">Precio *</FieldLabel>
                <Input id="price" type="number" step="0.01" {...register("price", { valueAsNumber: true })} />
                {errors.price && <FieldError>{errors.price.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="cost">Costo</FieldLabel>
                <Input id="cost" type="number" step="0.01" {...register("cost", { valueAsNumber: true })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="unit">Unidad</FieldLabel>
                <Input id="unit" {...register("unit")} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="sku">SKU</FieldLabel>
                <Input id="sku" {...register("sku")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="barcode">Código de barras</FieldLabel>
                <Input id="barcode" {...register("barcode")} />
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="stock">Stock</FieldLabel>
                <Input id="stock" type="number" {...register("stock", { valueAsNumber: true })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="minStock">Stock mínimo</FieldLabel>
                <Input id="minStock" type="number" {...register("minStock", { valueAsNumber: true })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="brand">Marca</FieldLabel>
                <Input id="brand" {...register("brand")} />
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="description">Descripción</FieldLabel>
              <Input id="description" {...register("description")} />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="mr-2" />}
              {product ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
