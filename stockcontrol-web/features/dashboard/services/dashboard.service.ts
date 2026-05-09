import { http } from "@/shared/api/http-client";

export interface DashboardSummary {
  today: { sales: number; revenue: number };
  monthly: { sales: number; revenue: number };
  inventory: { totalProducts: number; lowStockProducts: number };
  customers: { total: number };
  recentSales: Array<{
    id: string;
    saleDate: string;
    grandTotal: number;
    customer: { name: string } | null;
    _count: { items: number };
  }>;
}

export const dashboardService = {
  getSummary: () =>
    http.get<{ success: boolean; data: DashboardSummary }>("/dashboard"),
};
