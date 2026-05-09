"use client";

import { DollarSign, ShoppingCart, Package, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
  }).format(value);
}

export function SectionCards() {
  const { data, isLoading } = useDashboard();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: "Ventas hoy",
      value: data ? formatCurrency(data.today.revenue) : "$0",
      sub: `${data?.today.sales ?? 0} transacciones`,
      icon: DollarSign,
    },
    {
      label: "Ventas (30 días)",
      value: data ? formatCurrency(data.monthly.revenue) : "$0",
      sub: `${data?.monthly.sales ?? 0} transacciones`,
      icon: ShoppingCart,
    },
    {
      label: "Productos activos",
      value: data?.inventory.totalProducts ?? 0,
      sub: `${data?.inventory.lowStockProducts ?? 0} con stock bajo`,
      icon: Package,
    },
    {
      label: "Clientes activos",
      value: data?.customers.total ?? 0,
      sub: "Total registrados",
      icon: Users,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className="@container/card">
          <CardHeader>
            <CardDescription>{card.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {card.value}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">
                <card.icon className="size-3.5" />
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="text-muted-foreground">{card.sub}</div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
