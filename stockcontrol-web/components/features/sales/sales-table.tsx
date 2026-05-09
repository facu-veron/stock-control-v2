"use client";

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Sale } from "@/features/sales/types/sales.types";
import { SALE_STATUS_LABELS } from "@/features/sales/types/sales.types";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
  }).format(value);
}

function statusVariant(status: string): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "CONFIRMED": return "default";
    case "CANCELLED": return "destructive";
    default: return "outline";
  }
}

interface Props {
  sales: Sale[];
}

export function SalesTable({ sales }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Fecha</TableHead>
          <TableHead>Nro.</TableHead>
          <TableHead>Cliente</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead className="text-right">Items</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>CAE</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sales.length === 0 ? (
          <TableRow>
            <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
              No hay ventas registradas
            </TableCell>
          </TableRow>
        ) : (
          sales.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="text-muted-foreground">
                {new Date(s.saleDate).toLocaleDateString("es-AR")}
              </TableCell>
              <TableCell className="font-mono text-sm">{s.saleNumber || "—"}</TableCell>
              <TableCell className="font-medium">{s.customer?.name || "Consumidor final"}</TableCell>
              <TableCell>
                <Badge variant="outline">{s.invoiceType || "Ticket"}</Badge>
              </TableCell>
              <TableCell className="text-right tabular-nums">{s._count.items}</TableCell>
              <TableCell className="text-right tabular-nums font-medium">
                {formatCurrency(s.grandTotal)}
              </TableCell>
              <TableCell>
                <Badge variant={statusVariant(s.status)}>
                  {SALE_STATUS_LABELS[s.status]}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground font-mono text-xs">
                {s.cae || "—"}
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
