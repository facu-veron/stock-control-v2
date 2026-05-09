"use client";

import { useEffect, useState } from "react";
import { dashboardService, type DashboardSummary } from "../services/dashboard.service";

export function useDashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dashboardService
      .getSummary()
      .then((res) => setData(res.data))
      .catch(() => setError("No se pudo cargar el resumen"))
      .finally(() => setIsLoading(false));
  }, []);

  return { data, isLoading, error };
}
