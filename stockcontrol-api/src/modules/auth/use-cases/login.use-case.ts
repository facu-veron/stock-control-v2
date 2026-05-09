import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../../../shared/errors/app-error.js";
import { env } from "../../../config/env.js";
import { authRepository } from "../auth.repository.js";

interface LoginInput {
  email: string;
  password: string;
  tenantId?: string;
}

export async function login(input: LoginInput) {
  const user = await authRepository.findUserByEmail(input.email, input.tenantId);
  console.log("User found:", user);
  if (!user) {
    throw AppError.unauthorized("Credenciales inválidas");
  }

  if (!user.active) {
    throw AppError.unauthorized("Usuario desactivado");
  }

  const valid = await bcrypt.compare(input.password, user.password);
  if (!valid) {
    throw AppError.unauthorized("Credenciales inválidas");
  }

  const token = jwt.sign(
    { userId: user.id, tenantId: user.tenantId, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any },
  );

  return {
    data: {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        firstName: user.firstName ?? user.name,
        lastName: user.lastName ?? "",
        tenantId: user.tenantId,
        tenantName: user.Tenant.name,
      },
    },
  };
}
