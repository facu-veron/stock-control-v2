"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AfipPointOfSale } from "@/features/afip/types/afip.types";
import { RefreshCw } from "lucide-react";

interface Props {
  pointsOfSale: AfipPointOfSale[];
  credentialsConfigured: boolean;
  isSyncing: boolean;
  onSync: () => Promise<void>;
}

export function AfipPointsOfSaleCard({
  pointsOfSale,
  credentialsConfigured,
  isSyncing,
  onSync,
}: Props) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Puntos de venta</CardTitle>
          <CardDescription>
            Puntos de venta habilitados en ARCA para emitir comprobantes
          </CardDescription>
        </div>
        {credentialsConfigured && (
          <Button onClick={onSync} disabled={isSyncing} variant="outline" size="sm">
            {isSyncing ? <Spinner className="mr-2" /> : <RefreshCw className="size-4 mr-2" />}
            Sincronizar
          </Button>
        )}
      </CardHeader>
      <div className="px-6 pb-4">
        {!credentialsConfigured ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            Configure las credenciales para sincronizar los puntos de venta desde ARCA.
          </p>
        ) : pointsOfSale.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No hay puntos de venta sincronizados. Presione &quot;Sincronizar&quot; para obtenerlos desde ARCA.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nro</TableHead>
                <TableHead>Tipo de emisión</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pointsOfSale.map((pos) => (
                <TableRow key={pos.id}>
                  <TableCell className="font-mono font-medium">
                    {String(pos.ptoVta).padStart(5, "0")}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {pos.description ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={pos.active ? "default" : "secondary"}>
                      {pos.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </Card>
  );
}
