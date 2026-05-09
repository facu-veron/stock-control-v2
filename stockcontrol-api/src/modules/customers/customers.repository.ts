import { prisma } from "../../lib/prisma.js";
import type { DocumentType, TaxStatus } from "../../../generated/prisma/enums.js";
import type { PaginationParams, PaginatedResult } from "../../shared/types/index.js";

export interface CreateCustomerData {
  tenantId: string;
  name: string;
  documentType: DocumentType;
  documentNumber: string;
  taxStatus: TaxStatus;
  email?: string;
  phoneNumber?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  taxId?: string;
  creditLimit?: number;
  paymentTerms?: number;
  discount?: number;
  notes?: string;
}

export interface UpdateCustomerData extends Partial<Omit<CreateCustomerData, "tenantId">> {
  active?: boolean;
}

export interface CustomerFilters extends PaginationParams {
  tenantId: string;
  search?: string;
  taxStatus?: TaxStatus;
  active?: boolean;
}

export const customersRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.customer.findFirst({ where: { id, tenantId } });
  },

  async findByDocument(documentType: DocumentType, documentNumber: string, tenantId: string) {
    return prisma.customer.findFirst({
      where: { documentType, documentNumber, tenantId },
    });
  },

  async findMany(filters: CustomerFilters): Promise<PaginatedResult<NonNullable<Awaited<ReturnType<typeof prisma.customer.findFirst>>>>> {
    const { tenantId, page, limit, search, taxStatus, active } = filters;
    const offset = (page - 1) * limit;

    const where = {
      tenantId,
      ...(search ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { documentNumber: { contains: search } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      } : {}),
      ...(taxStatus ? { taxStatus } : {}),
      ...(active !== undefined ? { active } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        orderBy: { name: "asc" },
        skip: offset,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    return {
      data,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    };
  },

  async create(data: CreateCustomerData) {
    return prisma.customer.create({ data });
  },

  async update(id: string, data: UpdateCustomerData) {
    return prisma.customer.update({ where: { id }, data });
  },
};
