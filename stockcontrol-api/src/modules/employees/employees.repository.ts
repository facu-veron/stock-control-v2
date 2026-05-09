import { prisma } from "../../lib/prisma.js";
import type { Role } from "../../../generated/prisma/enums.js";
import type { PaginationParams } from "../../shared/types/index.js";

export interface CreateEmployeeData {
  tenantId: string;
  name: string;
  email: string;
  password: string;
  role?: Role;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  phone?: string;
}

export interface UpdateEmployeeData {
  name?: string;
  role?: Role;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  phone?: string;
  active?: boolean;
}

export interface EmployeeFilters extends PaginationParams {
  tenantId: string;
  search?: string;
  role?: Role;
  active?: boolean;
}

// Nunca exponer el campo password en los selects
const safeSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  firstName: true,
  lastName: true,
  phoneNumber: true,
  phone: true,
  active: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
};

export const employeesRepository = {
  async findById(id: string, tenantId: string) {
    return prisma.user.findFirst({ where: { id, tenantId }, select: safeSelect });
  },

  async findByEmail(email: string, tenantId: string) {
    return prisma.user.findFirst({ where: { email, tenantId }, select: safeSelect });
  },

  async findMany(filters: EmployeeFilters) {
    const { tenantId, page, limit, search, role, active } = filters;
    const offset = (page - 1) * limit;

    const where = {
      tenantId,
      ...(search ? {
        OR: [
          { name: { contains: search, mode: "insensitive" as const } },
          { email: { contains: search, mode: "insensitive" as const } },
        ],
      } : {}),
      ...(role ? { role } : {}),
      ...(active !== undefined ? { active } : {}),
    };

    const [data, total] = await Promise.all([
      prisma.user.findMany({ where, select: safeSelect, orderBy: { name: "asc" }, skip: offset, take: limit }),
      prisma.user.count({ where }),
    ]);

    return { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
  },

  async create(data: CreateEmployeeData) {
    return prisma.user.create({ data, select: safeSelect });
  },

  async update(id: string, data: UpdateEmployeeData) {
    return prisma.user.update({ where: { id }, data, select: safeSelect });
  },
};
