"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0 }).format(value);
}

export function RecentSales() {
  const { data, isLoading } = useDashboard();

  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }

  const sales = data?.recentSales ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Últimas ventas</CardTitle>
        <CardDescription>Las 5 ventas más recientes</CardDescription>
      </CardHeader>
      <div className="px-6 pb-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead className="text-right">Items</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                  No hay ventas registradas
                </TableCell>
              </TableRow>
            ) : (
              sales.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="text-muted-foreground">
                    {new Date(s.saleDate).toLocaleDateString("es-AR")}
                  </TableCell>
                  <TableCell className="font-medium">
                    {s.customer?.name ?? "Consumidor final"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{s._count.items}</TableCell>
                  <TableCell className="text-right tabular-nums font-medium">
                    {formatCurrency(s.grandTotal)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
