"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { z } from "zod";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel, FieldError, FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import type { Employee } from "@/features/employees/types/employees.types";

const employeeSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  email: z.string().email("Email inválido"),
  password: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phoneNumber: z.string().optional(),
  role: z.enum(["ADMIN", "EMPLOYEE"]).optional(),
});

type FormValues = z.infer<typeof employeeSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee?: Employee | null;
  onSubmit: (data: FormValues) => Promise<void>;
}

export function EmployeeFormDialog({ open, onOpenChange, employee, onSubmit }: Props) {
  const isEdit = !!employee;

  const {
    register, handleSubmit, reset, formState: { errors, isSubmitting }, setError,
  } = useForm<FormValues>({ resolver: standardSchemaResolver(employeeSchema) });

  useEffect(() => {
    if (open) {
      reset({
        name: employee?.name ?? "",
        email: employee?.email ?? "",
        firstName: employee?.firstName ?? "",
        lastName: employee?.lastName ?? "",
        phoneNumber: employee?.phoneNumber ?? "",
        role: employee?.role ?? "EMPLOYEE",
        password: "",
      });
    }
  }, [open, employee, reset]);

  async function handle(data: FormValues) {
    if (!isEdit && (!data.password || data.password.length < 6)) {
      setError("password", { message: "La contraseña debe tener al menos 6 caracteres" });
      return;
    }
    const cleaned = { ...data, password: data.password || undefined };
    await onSubmit(cleaned);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar empleado" : "Nuevo empleado"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(handle)}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="emp-name">Nombre de usuario *</FieldLabel>
              <Input id="emp-name" {...register("name")} />
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="emp-firstName">Nombre</FieldLabel>
                <Input id="emp-firstName" {...register("firstName")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="emp-lastName">Apellido</FieldLabel>
                <Input id="emp-lastName" {...register("lastName")} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="emp-email">Email *</FieldLabel>
              <Input id="emp-email" type="email" {...register("email")} />
              {errors.email && <FieldError>{errors.email.message}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="emp-password">
                {isEdit ? "Nueva contraseña (dejar vacío para no cambiar)" : "Contraseña *"}
              </FieldLabel>
              <Input id="emp-password" type="password" {...register("password")} />
              {errors.password && <FieldError>{errors.password.message}</FieldError>}
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="emp-role">Rol</FieldLabel>
                <select
                  id="emp-role"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  {...register("role")}
                >
                  <option value="EMPLOYEE">Empleado</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="emp-phone">Teléfono</FieldLabel>
                <Input id="emp-phone" {...register("phoneNumber")} />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner className="mr-2" />}
              {isEdit ? "Guardar" : "Crear"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
