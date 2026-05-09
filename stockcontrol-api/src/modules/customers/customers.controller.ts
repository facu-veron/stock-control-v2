import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { AppError } from "../../shared/errors/app-error.js";
import { customersRepository } from "./customers.repository.js";
import { createCustomer } from "./use-cases/create-customer.use-case.js";

export const customersController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await customersRepository.findMany({
        tenantId: req.user.tenantId,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        search: req.query.search as string,
        active: req.query.active === undefined ? undefined : req.query.active === "true",
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const customer = await customersRepository.findById(param(req.params.id), req.user.tenantId);
      if (!customer) throw AppError.notFound("Cliente");
      res.json({ success: true, data: customer });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const customer = await createCustomer({ ...req.body, tenantId: req.user.tenantId });
      res.status(201).json({ success: true, data: customer });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await customersRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Cliente");
      const customer = await customersRepository.update(id, req.body);
      res.json({ success: true, data: customer });
    } catch (error) {
      next(error);
    }
  },
};
