import { prisma } from "../../lib/prisma.js";
import type { PaginationParams, PaginatedResult } from "../../shared/types/index.js";

// Input types — lo que recibe el repository
export interface CreateProductData {
  tenantId: string;
  name: string;
  categoryId: string;
  price: number;
  sku?: string;
  barcode?: string;
  description?: string;
  cost?: number;
  stock?: number;
  minStock?: number;
  supplierId?: string;
  ivaRate?: number;
  brand?: string;
  unit?: string;
  image?: string;
}

export interface UpdateProductData {
  name?: string;
  categoryId?: string;
  price?: number;
  sku?: string;
  barcode?: string;
  description?: string;
  cost?: number;
  stock?: number;
  minStock?: number;
  supplierId?: string;
  ivaRate?: number;
  brand?: string;
  unit?: string;
  image?: string;
  active?: boolean;
}

export interface ProductFilters extends PaginationParams {
  tenantId: string;
  search?: string;
  categoryId?: string;
  supplierId?: string;
  active?: boolean;
}

// Output type — lo que retorna el repository
export type ProductRecord = Awaited<ReturnType<typeof prisma.product.findFirst>>;

export const productsRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.product.findFirst({
      where: { id, tenantId },
      include: { category: true, supplier: true },
    });
  },

  async findBySku(sku: string, tenantId: string) {
    return prisma.product.findFirst({
      where: { sku, tenantId },
    });
  },

  async findMany(filters: ProductFilters): Promise<PaginatedResult<NonNullable<ProductRecord>>> {
    const { tenantId, page, limit, search, categoryId, supplierId, active } = filters;
    const offset = (page - 1) * limit;

    const where = {
      tenantId,
      ...(search ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { sku: { contains: search, mode: "insensitive" as const } },
          { barcode: { contains: search, mode: "insensitive" as const } },
        ],
      } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(supplierId ? { supplierId } : {}),
      ...(active !== undefined ? { active } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true, supplier: true },
        orderBy: { name: "asc" },
        skip: offset,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  },

  async create(data: CreateProductData) {
    return prisma.product.create({
      data: {
        tenantId: data.tenantId,
        name: data.name,
        categoryId: data.categoryId,
        price: data.price,
        sku: data.sku,
        barcode: data.barcode,
        description: data.description,
        cost: data.cost,
        stock: data.stock ?? 0,
        minStock: data.minStock ?? 0,
        supplierId: data.supplierId,
        ivaRate: data.ivaRate,
        brand: data.brand,
        unit: data.unit,
        image: data.image,
      },
      include: { category: true, supplier: true },
    });
  },

  async update(id: string, tenantId: string, data: UpdateProductData) {
    return prisma.product.update({
      where: { id },
      data,
      include: { category: true, supplier: true },
    });
  },

  async delete(id: string, tenantId: string) {
    return prisma.product.delete({
      where: { id },
    });
  },
};
