import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { AppError } from "../../shared/errors/app-error.js";
import { suppliersRepository } from "./suppliers.repository.js";

export const suppliersController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await suppliersRepository.findMany({
        tenantId: req.user.tenantId,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        search: req.query.search as string,
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const supplier = await suppliersRepository.findById(param(req.params.id), req.user.tenantId);
      if (!supplier) throw AppError.notFound("Proveedor");
      res.json({ success: true, data: supplier });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const supplier = await suppliersRepository.create({ ...req.body, tenantId: req.user.tenantId });
      res.status(201).json({ success: true, data: supplier });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await suppliersRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Proveedor");
      const supplier = await suppliersRepository.update(id, req.body);
      res.json({ success: true, data: supplier });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const existing = await suppliersRepository.findById(id, req.user.tenantId);
      if (!existing) throw AppError.notFound("Proveedor");
      if (existing._count.products > 0) {
        throw AppError.conflict(
          "No se puede eliminar un proveedor con productos asociados",
          "SUPPLIER_HAS_PRODUCTS",
        );
      }
      await suppliersRepository.delete(id);
      res.json({ success: true, message: "Proveedor eliminado" });
    } catch (error) {
      next(error);
    }
  },

  async createContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const supplierId = param(req.params.id);
      const supplier = await suppliersRepository.findById(supplierId, req.user.tenantId);
      if (!supplier) throw AppError.notFound("Proveedor");
      const contact = await suppliersRepository.createContact({ ...req.body, supplierId });
      res.status(201).json({ success: true, data: contact });
    } catch (error) {
      next(error);
    }
  },

  async deleteContact(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const supplierId = param(req.params.id);
      const supplier = await suppliersRepository.findById(supplierId, req.user.tenantId);
      if (!supplier) throw AppError.notFound("Proveedor");
      await suppliersRepository.deleteContact(param(req.params.contactId));
      res.json({ success: true, message: "Contacto eliminado" });
    } catch (error) {
      next(error);
    }
  },
};
