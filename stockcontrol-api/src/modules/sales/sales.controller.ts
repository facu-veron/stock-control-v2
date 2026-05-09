import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { AppError } from "../../shared/errors/app-error.js";
import { salesRepository } from "./sales.repository.js";
import { createSale } from "./use-cases/create-sale.use-case.js";

export const salesController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await salesRepository.findMany({
        tenantId: req.user.tenantId,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        status: req.query.status as string,
        customerId: req.query.customerId as string,
        employeeId: req.query.employeeId as string,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const sale = await salesRepository.findById(param(req.params.id), req.user.tenantId);
      if (!sale) throw AppError.notFound("Venta");
      res.json({ success: true, data: sale });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const sale = await createSale(req.body, req.user);
      res.status(201).json({ success: true, data: sale });
    } catch (error) {
      next(error);
    }
  },
};
