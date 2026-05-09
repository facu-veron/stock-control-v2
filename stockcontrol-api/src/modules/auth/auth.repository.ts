import { prisma } from "../../lib/prisma.js";

export interface CreateUserData {
  name: string;
  email: string;
  password: string;
  tenantName: string;
  cuit: string;
}

export const authRepository = {
  async findUserByEmail(email: string, tenantId?: string) {
    return prisma.user.findFirst({
      where: { email, ...(tenantId ? { tenantId } : {}) },
      include: { Tenant: true },
    });
  },

  async findTenantByName(name: string) {
    return prisma.tenant.findUnique({ where: { name } });
  },

  async findTenantByCuit(cuit: string) {
    return prisma.tenant.findUnique({ where: { cuit } });
  },

  async createTenantWithAdmin(data: CreateUserData & { hashedPassword: string }) {
    return prisma.tenant.create({
      data: {
        name: data.tenantName,
        cuit: data.cuit,
        users: {
          create: {
            name: data.name,
            email: data.email,
            password: data.hashedPassword,
            role: "ADMIN",
          },
        },
      },
      include: {
        users: { select: { id: true, name: true, email: true, role: true } },
      },
    });
  },
};
