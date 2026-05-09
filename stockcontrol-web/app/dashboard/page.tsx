import { SectionCards } from "@/components/features/dashboard/section-cards";
import { RecentSales } from "@/components/features/dashboard/recent-sales";
import { LowStockAlert } from "@/components/features/dashboard/low-stock-alert";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <SectionCards />
      <div className="px-4 lg:px-6 flex flex-col gap-4">
        <LowStockAlert />
        <RecentSales />
      </div>
    </div>
  );
}
