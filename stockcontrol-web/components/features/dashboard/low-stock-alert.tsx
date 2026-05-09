"use client";

import { AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";

export function LowStockAlert() {
  const { data } = useDashboard();

  const count = data?.inventory.lowStockProducts ?? 0;
  if (count === 0) return null;

  return (
    <Card className="border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30">
      <CardHeader className="flex-row items-center gap-3 py-3">
        <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400 shrink-0" />
        <CardTitle className="text-sm font-medium text-amber-800 dark:text-amber-300">
          {count} {count === 1 ? "producto tiene" : "productos tienen"} stock bajo
        </CardTitle>
      </CardHeader>
    </Card>
  );
}
