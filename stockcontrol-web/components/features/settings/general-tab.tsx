"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldLabel, FieldGroup } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useSettings } from "@/features/settings/hooks/use-settings";
import type { SettingsFormData } from "@/features/settings/types/settings.types";

export function GeneralTab() {
  const { settings, isLoading, update } = useSettings();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<SettingsFormData>();

  useEffect(() => {
    if (settings) {
      reset({
        businessName: settings.businessName ?? "",
        businessAddress: settings.businessAddress ?? "",
        businessPhone: settings.businessPhone ?? "",
        businessEmail: settings.businessEmail ?? "",
        businessWebsite: settings.businessWebsite ?? "",
        defaultTaxRate: settings.defaultTaxRate ?? 21,
        invoicePrefix: settings.invoicePrefix ?? "",
        salePrefix: settings.salePrefix ?? "",
        lowStockAlert: settings.lowStockAlert ?? true,
        negativeStockAllowed: settings.negativeStockAllowed ?? false,
        autoReduceStock: settings.autoReduceStock ?? true,
        pricesIncludeTax: settings.pricesIncludeTax ?? false,
        currency: settings.currency ?? "ARS",
        currencySymbol: settings.currencySymbol ?? "$",
      });
    }
  }, [settings, reset]);

  async function onSubmit(data: SettingsFormData) {
    await update(data);
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      {/* Business info */}
      <Card>
        <CardHeader>
          <CardTitle>Datos del negocio</CardTitle>
          <CardDescription>Informacion que aparecera en comprobantes y facturas</CardDescription>
        </CardHeader>
        <div className="px-6 pb-2">
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="businessName">Nombre / Razon social</FieldLabel>
                <Input id="businessName" {...register("businessName")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="businessEmail">Email</FieldLabel>
                <Input id="businessEmail" type="email" {...register("businessEmail")} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="businessAddress">Direccion</FieldLabel>
              <Input id="businessAddress" {...register("businessAddress")} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="businessPhone">Telefono</FieldLabel>
                <Input id="businessPhone" {...register("businessPhone")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="businessWebsite">Sitio web</FieldLabel>
                <Input id="businessWebsite" {...register("businessWebsite")} />
              </Field>
            </div>
          </FieldGroup>
        </div>
      </Card>

      {/* Billing */}
      <Card>
        <CardHeader>
          <CardTitle>Facturacion</CardTitle>
          <CardDescription>Prefijos y configuracion fiscal</CardDescription>
        </CardHeader>
        <div className="px-6 pb-2">
          <FieldGroup>
            <div className="grid grid-cols-3 gap-4">
              <Field>
                <FieldLabel htmlFor="invoicePrefix">Prefijo factura</FieldLabel>
                <Input id="invoicePrefix" placeholder="FA-" {...register("invoicePrefix")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="salePrefix">Prefijo venta</FieldLabel>
                <Input id="salePrefix" placeholder="V-" {...register("salePrefix")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="defaultTaxRate">IVA por defecto (%)</FieldLabel>
                <Input id="defaultTaxRate" type="number" {...register("defaultTaxRate", { valueAsNumber: true })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Field>
                <FieldLabel htmlFor="currency">Moneda</FieldLabel>
                <Input id="currency" {...register("currency")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="currencySymbol">Simbolo</FieldLabel>
                <Input id="currencySymbol" {...register("currencySymbol")} />
              </Field>
            </div>
          </FieldGroup>
        </div>
      </Card>

      {/* Stock & behavior */}
      <Card>
        <CardHeader>
          <CardTitle>Inventario y comportamiento</CardTitle>
        </CardHeader>
        <div className="px-6 pb-6 space-y-4">
          <SwitchField
            id="lowStockAlert"
            label="Alertas de stock bajo"
            description="Mostrar alerta cuando un producto esta por debajo del stock minimo"
            checked={watch("lowStockAlert") ?? true}
            onCheckedChange={(v) => setValue("lowStockAlert", v)}
          />
          <Separator />
          <SwitchField
            id="autoReduceStock"
            label="Reducir stock automaticamente"
            description="Al confirmar una venta, descontar stock de los productos"
            checked={watch("autoReduceStock") ?? true}
            onCheckedChange={(v) => setValue("autoReduceStock", v)}
          />
          <Separator />
          <SwitchField
            id="negativeStockAllowed"
            label="Permitir stock negativo"
            description="Permitir vender aunque el stock sea 0"
            checked={watch("negativeStockAllowed") ?? false}
            onCheckedChange={(v) => setValue("negativeStockAllowed", v)}
          />
          <Separator />
          <SwitchField
            id="pricesIncludeTax"
            label="Precios incluyen IVA"
            description="Los precios de productos ya incluyen el impuesto"
            checked={watch("pricesIncludeTax") ?? false}
            onCheckedChange={(v) => setValue("pricesIncludeTax", v)}
          />
        </div>
      </Card>

      {/* AFIP link */}
      <Card>
        <CardHeader>
          <CardTitle>AFIP / ARCA</CardTitle>
          <CardDescription>Integracion con facturacion electronica</CardDescription>
        </CardHeader>
        <div className="px-6 pb-6">
          <div className="flex items-center justify-between rounded-lg border p-4">
            <div>
              <p className="text-sm font-medium">Facturacion electronica</p>
              <p className="text-xs text-muted-foreground">
                Configure certificados, puntos de venta y pruebe la conexion con ARCA
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/settings/afip">Configurar</Link>
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Spinner className="mr-2" />}
          Guardar configuracion
        </Button>
      </div>
    </form>
  );
}

function SwitchField({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <label htmlFor={id} className="text-sm font-medium cursor-pointer">
          {label}
        </label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
