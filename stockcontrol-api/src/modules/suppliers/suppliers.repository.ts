import { prisma } from "../../lib/prisma.js";
import type { PaginationParams, PaginatedResult } from "../../shared/types/index.js";

export interface CreateSupplierData {
  tenantId: string;
  name: string;
  description?: string;
  contact?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
}

export interface CreateSupplierContactData {
  supplierId: string;
  name: string;
  position?: string;
  phone?: string;
  email?: string;
  notes?: string;
  isPrimary?: boolean;
}

export interface SupplierFilters extends PaginationParams {
  tenantId: string;
  search?: string;
}

type SupplierWithContacts = Awaited<ReturnType<typeof prisma.supplier.findFirst>> & {
  contacts?: Awaited<ReturnType<typeof prisma.supplierContact.findMany>>;
};

export const suppliersRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.supplier.findFirst({
      where: { id, tenantId },
      include: { contacts: true, _count: { select: { products: true } } },
    });
  },

  async findMany(filters: SupplierFilters) {
    const { tenantId, page, limit, search } = filters;
    const offset = (page - 1) * limit;

    const where = {
      tenantId,
      ...(search ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.supplier.findMany({
        where,
        include: { _count: { select: { products: true } }, contacts: { where: { isPrimary: true } } },
        orderBy: { name: "asc" },
        skip: offset,
        take: limit,
      }),
      prisma.supplier.count({ where }),
    ]);

    return {
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  },

  async create(data: CreateSupplierData) {
    return prisma.supplier.create({ data, include: { contacts: true } });
  },

  async update(id: string, data: Partial<CreateSupplierData>) {
    return prisma.supplier.update({
      where: { id },
      data,
      include: { contacts: true },
    });
  },

  async delete(id: string) {
    return prisma.supplier.delete({ where: { id } });
  },

  async createContact(data: CreateSupplierContactData) {
    if (data.isPrimary) {
      await prisma.supplierContact.updateMany({
        where: { supplierId: data.supplierId, isPrimary: true },
        data: { isPrimary: false },
      });
    }
    return prisma.supplierContact.create({ data });
  },

  async deleteContact(contactId: string) {
    return prisma.supplierContact.delete({ where: { id: contactId } });
  },
};
