import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { AppError } from "../../shared/errors/app-error.js";
import { employeesRepository } from "./employees.repository.js";
import { createEmployee } from "./use-cases/create-employee.use-case.js";

export const employeesController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await employeesRepository.findMany({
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
      const employee = await employeesRepository.findById(param(req.params.id), req.user.tenantId);
      if (!employee) throw AppError.notFound("Empleado");
      res.json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const employee = await createEmployee({ ...req.body, tenantId: req.user.tenantId });
      res.status(201).json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await employeesRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Empleado");

      // Un empleado no puede cambiar su propio rol
      if (id === req.user.userId && req.body.role && req.body.role !== existing.role) {
        throw AppError.forbidden("No podés cambiar tu propio rol");
      }

      const employee = await employeesRepository.update(id, req.body);
      res.json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  },

  async deactivate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      if (id === req.user.userId) {
        throw AppError.forbidden("No podés desactivar tu propia cuenta");
      }
      const existing = await employeesRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Empleado");
      const employee = await employeesRepository.update(id, { active: false });
      res.json({ success: true, data: employee });
    } catch (error) {
      next(error);
    }
  },
};
