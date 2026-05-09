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
import type { Customer } from "@/features/customers/types/customers.types";

const customerSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  documentType: z.enum(["DNI", "CUIT", "CUIL", "PASAPORTE"]),
  documentNumber: z.string().min(1, "El número de documento es requerido"),
  taxStatus: z.enum(["RESPONSABLE_INSCRIPTO", "MONOTRIBUTO", "EXENTO", "CONSUMIDOR_FINAL"]),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  phoneNumber: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  taxId: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof customerSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  onSubmit: (data: FormValues) => Promise<void>;
}

export function CustomerFormDialog({ open, onOpenChange, customer, onSubmit }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: standardSchemaResolver(customerSchema),
  });

  useEffect(() => {
    if (open) {
      reset({
        name: customer?.name ?? "",
        documentType: customer?.documentType ?? "DNI",
        documentNumber: customer?.documentNumber ?? "",
        taxStatus: customer?.taxStatus ?? "CONSUMIDOR_FINAL",
        email: customer?.email ?? "",
        phoneNumber: customer?.phoneNumber ?? "",
        address: customer?.address ?? "",
        city: customer?.city ?? "",
        state: customer?.state ?? "",
        postalCode: customer?.postalCode ?? "",
        taxId: customer?.taxId ?? "",
        notes: customer?.notes ?? "",
      });
    }
  }, [open, customer, reset]);

  async function handle(data: FormValues) {
    await onSubmit(data);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{customer ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(handle)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Nombre *</FieldLabel>
              <Input id="name" {...register("name")} />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>

            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="documentType">Tipo doc. *</FieldLabel>
                <select
                  id="documentType"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  {...register("documentType")}
                >
                  <option value="DNI">DNI</option>
                  <option value="CUIT">CUIT</option>
                  <option value="CUIL">CUIL</option>
                  <option value="PASAPORTE">Pasaporte</option>
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="documentNumber">Nro. documento *</FieldLabel>
                <Input id="documentNumber" {...register("documentNumber")} />
                {errors.documentNumber && <FieldError>{errors.documentNumber.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="taxStatus">Cond. fiscal *</FieldLabel>
                <select
                  id="taxStatus"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  {...register("taxStatus")}
                >
                  <option value="CONSUMIDOR_FINAL">Consumidor Final</option>
                  <option value="RESPONSABLE_INSCRIPTO">Resp. Inscripto</option>
                  <option value="MONOTRIBUTO">Monotributo</option>
                  <option value="EXENTO">Exento</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" type="email" {...register("email")} />
                {errors.email && <FieldError>{errors.email.message}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="phoneNumber">Teléfono</FieldLabel>
                <Input id="phoneNumber" {...register("phoneNumber")} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="address">Dirección</FieldLabel>
                <Input id="address" {...register("address")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="city">Ciudad</FieldLabel>
                <Input id="city" {...register("city")} />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="taxId">CUIT (fiscal)</FieldLabel>
                <Input id="taxId" {...register("taxId")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="notes">Notas</FieldLabel>
                <Input id="notes" {...register("notes")} />
              </Field>
            </div>
          </FieldGroup>

          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="mr-2" />}
              {customer ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
