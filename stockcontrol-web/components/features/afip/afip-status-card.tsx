"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AFIP_MODE_LABELS,
  TOKEN_STATUS_LABELS,
  TOKEN_STATUS_VARIANT,
  type AfipStatus,
} from "@/features/afip/types/afip.types";
import { Shield, Radio, MapPin, Key } from "lucide-react";

interface Props {
  status: AfipStatus | null;
  isLoading: boolean;
}

export function AfipStatusCard({ status, isLoading }: Props) {
  if (isLoading) {
    return <Skeleton className="h-32 w-full rounded-xl" />;
  }

  if (!status) return null;

  const items = [
    {
      icon: Radio,
      label: "Entorno",
      value: AFIP_MODE_LABELS[status.mode] ?? status.mode,
    },
    {
      icon: Shield,
      label: "Credenciales",
      value: status.credentialsConfigured ? "Configuradas" : "No configuradas",
      variant: status.credentialsConfigured ? "default" as const : "secondary" as const,
    },
    {
      icon: Key,
      label: "Token WSAA",
      value: TOKEN_STATUS_LABELS[status.tokenStatus] ?? status.tokenStatus,
      variant: TOKEN_STATUS_VARIANT[status.tokenStatus] ?? "secondary" as const,
    },
    {
      icon: MapPin,
      label: "Puntos de venta",
      value: `${status.activePointsOfSale} activos / ${status.pointsOfSale} total`,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Estado AFIP / ARCA</CardTitle>
        <CardDescription>Resumen de la integración con facturación electrónica</CardDescription>
      </CardHeader>
      <div className="px-6 pb-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map((item) => (
            <div key={item.label} className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <item.icon className="size-3.5" />
                {item.label}
              </div>
              {item.variant ? (
                <Badge variant={item.variant} className="w-fit">
                  {item.value}
                </Badge>
              ) : (
                <span className="text-sm font-medium">{item.value}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
