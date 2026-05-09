import type { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../errors/app-error.js";
import type { AuthenticatedRequest, TenantContext } from "../types/index.js";

export function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(AppError.unauthorized("Token no proporcionado"));
  }

  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as TenantContext;
    req.user = {
      tenantId: payload.tenantId,
      userId: payload.userId,
      role: payload.role,
    };
    next();
  } catch {
    next(AppError.unauthorized("Token inválido o expirado"));
  }
}

export function requireAdmin(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  if (req.user.role !== "ADMIN") {
    return next(AppError.forbidden("Se requiere rol de administrador"));
  }
  next();
}
