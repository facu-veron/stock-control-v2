import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { param } from "../../shared/utils/params.js";
import { listProducts } from "./use-cases/list-products.use-case.js";
import { createProduct } from "./use-cases/create-product.use-case.js";
import { updateProduct } from "./use-cases/update-product.use-case.js";
import { deleteProduct } from "./use-cases/delete-product.use-case.js";
import { productsRepository } from "./products.repository.js";
import { AppError } from "../../shared/errors/app-error.js";

export const productsController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await listProducts({
        tenantId: req.user.tenantId,
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 20,
        search: req.query.search as string,
        categoryId: req.query.categoryId as string,
        supplierId: req.query.supplierId as string,
        active: req.query.active === undefined ? undefined : req.query.active === "true",
      });
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const product = await productsRepository.findById(id, req.user.tenantId);
      if (!product) throw AppError.notFound("Producto");
      res.json({ success: true, data: product });
    } catch (error) {
      next(error);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const product = await createProduct({
        ...req.body,
        tenantId: req.user.tenantId,
      });
      res.status(201).json({ success: true, data: product });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      const product = await updateProduct(id, req.user.tenantId, req.body);
      res.json({ success: true, data: product });
    } catch (error) {
      next(error);
    }
  },

  async delete(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const id = param(req.params.id);
      await deleteProduct(id, req.user.tenantId);
      res.json({ success: true, message: "Producto eliminado" });
    } catch (error) {
      next(error);
    }
  },
};
