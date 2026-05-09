import { prisma } from "../../lib/prisma.js";

export interface CreateCategoryData {
  tenantId: string;
  name: string;
  description?: string;
  color?: string;
  sortOrder?: number;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
  color?: string;
  sortOrder?: number;
}

export const categoriesRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.category.findFirst({ where: { id, tenantId } });
  },

  async findAll(tenantId: string) {
    return prisma.category.findMany({
      where: { tenantId },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: true } } },
    });
  },

  async create(data: CreateCategoryData) {
    return prisma.category.create({ data });
  },

  async update(id: string, data: UpdateCategoryData) {
    return prisma.category.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.category.delete({ where: { id } });
  },
};
