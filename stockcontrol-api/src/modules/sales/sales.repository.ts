import { prisma } from "../../lib/prisma.js";
import type { PaginationParams } from "../../shared/types/index.js";

export interface SaleItemInput {
  productId: string;
  productName: string;
  skuSnapshot?: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number;
  discount?: number;
  ivaRate?: number;
  lineTotal: number;
}

export interface CreateSaleData {
  tenantId: string;
  employeeId?: string;
  customerId?: string;
  posId?: string;
  ptoVta: number;
  cbteTipo: number;
  subtotal: number;
  taxTotal?: number;
  discountTotal?: number;
  grandTotal: number;
  currencyId?: string;
  exchangeRate?: number;
  notes?: string;
  status: string;
  paymentStatus: string;
  saleDate?: Date;
  items: SaleItemInput[];
}

export interface UpdateSaleAfipData {
  cae?: string;
  caeVto?: Date;
  cbteNro?: number;
  afipStatus?: string;
  afipError?: string;
  status?: string;
  saleNumber?: string;
}

export interface SaleFilters extends PaginationParams {
  tenantId: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  customerId?: string;
  employeeId?: string;
}

export const salesRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.sale.findFirst({
      where: { id, tenantId },
      include: {
        customer: true,
        employee: { select: { id: true, name: true, email: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true } } } },
        pos: true,
        currency: true,
      },
    });
  },

  async findMany(filters: SaleFilters) {
    const { tenantId, page, limit, startDate, endDate, status, customerId, employeeId } = filters;
    const offset = (page - 1) * limit;

    const where = {
      tenantId,
      ...(status ? { status } : {}),
      ...(customerId ? { customerId } : {}),
      ...(employeeId ? { employeeId } : {}),
      ...(startDate || endDate ? {
        saleDate: {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(new Date(endDate).setHours(23, 59, 59, 999)) } : {}),
        },
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.sale.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, documentNumber: true } },
          employee: { select: { id: true, name: true } },
          _count: { select: { items: true } },
        },
        orderBy: { saleDate: "desc" },
        skip: offset,
        take: limit,
      }),
      prisma.sale.count({ where }),
    ]);

    return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  },

  async create(data: CreateSaleData) {
    const { items, ...saleData } = data;
    return prisma.sale.create({
      data: {
        ...saleData,
        items: { create: items.map(item => ({ ...item, tenantId: data.tenantId })) },
      },
      include: {
        customer: true,
        items: true,
        pos: true,
      },
    });
  },

  async updateAfipData(id: string, tenantId: string, data: UpdateSaleAfipData) {
    return prisma.sale.update({
      where: { id },
      data,
    });
  },

  async getNextSaleNumber(tenantId: string): Promise<string> {
    const count = await prisma.sale.count({ where: { tenantId } });
    return String(count + 1).padStart(8, "0");
  },
};
