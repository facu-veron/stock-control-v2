import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { categoriesRepository } from "./categories.repository.js";
import { AppError } from "../../shared/errors/app-error.js";

export const categoriesController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const categories = await categoriesRepository.findAll(req.user.tenantId);
      res.json({ success: true, data: categories });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const category = await categoriesRepository.findById(id, req.user.tenantId);
      if (!category) throw AppError.notFound("Categoría");
      res.json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const category = await categoriesRepository.create({
        ...req.body,
        tenantId: req.user.tenantId,
      });
      res.status(201).json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await categoriesRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Categoría");
      const category = await categoriesRepository.update(id, req.body);
      res.json({ success: true, data: category });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await categoriesRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Categoría");
      await categoriesRepository.delete(id);
      res.json({ success: true, message: "Categoría eliminada" });
    } catch (error) {
      next(error);
    }
  },
};
