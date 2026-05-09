import { prisma } from "../../lib/prisma.js";

export const dashboardRepository = {
  async getSummary(tenantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);

    const [
      todaySales,
      monthlySales,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      recentSales,
    ] = await Promise.all([
      // Ventas de hoy
      prisma.sale.aggregate({
        where: { tenantId, status: "CONFIRMED", saleDate: { gte: today, lt: tomorrow } },
        _count: { id: true },
        _sum: { grandTotal: true },
      }),
      // Ventas últimos 30 días
      prisma.sale.aggregate({
        where: { tenantId, status: "CONFIRMED", saleDate: { gte: thirtyDaysAgo } },
        _count: { id: true },
        _sum: { grandTotal: true },
      }),
      // Total productos activos
      prisma.product.count({ where: { tenantId, active: true } }),
      // Productos con stock bajo
      prisma.product.count({
        where: { tenantId, active: true, trackInventory: true, stock: { lte: prisma.product.fields.minStock } },
      }).catch(() =>
        // fallback si la comparación de campos falla
        prisma.product.count({ where: { tenantId, active: true, stock: { lte: 5 } } }),
      ),
      // Total clientes activos
      prisma.customer.count({ where: { tenantId, active: true } }),
      // Últimas 5 ventas
      prisma.sale.findMany({
        where: { tenantId },
        include: {
          customer: { select: { name: true } },
          _count: { select: { items: true } },
        },
        orderBy: { saleDate: "desc" },
        take: 5,
      }),
    ]);

    return {
      today: {
        sales: todaySales._count.id,
        revenue: Number(todaySales._sum.grandTotal ?? 0),
      },
      monthly: {
        sales: monthlySales._count.id,
        revenue: Number(monthlySales._sum.grandTotal ?? 0),
      },
      inventory: {
        totalProducts,
        lowStockProducts,
      },
      customers: {
        total: totalCustomers,
      },
      recentSales,
    };
  },
};
