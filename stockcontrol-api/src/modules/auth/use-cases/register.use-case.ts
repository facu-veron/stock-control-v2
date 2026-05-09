import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../../../shared/errors/app-error.js";
import { env } from "../../../config/env.js";
import { authRepository } from "../auth.repository.js";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  tenantName: string;
  cuit: string;
}

export async function register(input: RegisterInput) {
  const existingTenant = await authRepository.findTenantByCuit(input.cuit);
  if (existingTenant) {
    throw AppError.conflict("Ya existe un negocio con ese CUIT", "DUPLICATE_CUIT");
  }

  const existingName = await authRepository.findTenantByName(input.tenantName);
  if (existingName) {
    throw AppError.conflict("Ya existe un negocio con ese nombre", "DUPLICATE_TENANT_NAME");
  }

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const tenant = await authRepository.createTenantWithAdmin({
    ...input,
    hashedPassword,
  });

  const user = tenant.users[0];

  const token = jwt.sign(
    { userId: user.id, tenantId: tenant.id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any },
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: tenant.id,
      tenantName: tenant.name,
    },
  };
}
