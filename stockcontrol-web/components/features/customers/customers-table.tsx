"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pencil } from "lucide-react";
import type { Customer } from "@/features/customers/types/customers.types";
import { TAX_STATUS_LABELS } from "@/features/customers/types/customers.types";

interface Props {
  customers: Customer[];
  onEdit: (customer: Customer) => void;
}

export function CustomersTable({ customers, onEdit }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Nombre</TableHead>
          <TableHead>Documento</TableHead>
          <TableHead>Cond. Fiscal</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Teléfono</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead className="w-16" />
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
              No hay clientes registrados
            </TableCell>
          </TableRow>
        ) : (
          customers.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell className="text-muted-foreground">
                {c.documentType} {c.documentNumber}
              </TableCell>
              <TableCell>
                <Badge variant="outline">{TAX_STATUS_LABELS[c.taxStatus]}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{c.email || "—"}</TableCell>
              <TableCell className="text-muted-foreground">{c.phoneNumber || "—"}</TableCell>
              <TableCell>
                <Badge variant={c.active ? "default" : "secondary"}>
                  {c.active ? "Activo" : "Inactivo"}
                </Badge>
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" onClick={() => onEdit(c)}>
                  <Pencil className="size-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
