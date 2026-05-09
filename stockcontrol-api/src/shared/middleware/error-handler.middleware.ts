import type { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error.js";
import { env } from "../../config/env.js";

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Prisma unique constraint
  if (err.constructor?.name === "PrismaClientKnownRequestError" && (err as any).code === "P2002") {
    res.status(409).json({
      success: false,
      error: "Registro duplicado",
      code: "DUPLICATE",
    });
    return;
  }

  console.error(`[ERROR]`, err);
  res.status(500).json({
    success: false,
    error: "Error interno del servidor",
    ...(env.isProduction ? {} : { stack: err.stack }),
  });
}
