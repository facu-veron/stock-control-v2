import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { settingsRepository } from "./settings.repository.js";

export const settingsController = {
  async get(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settings = await settingsRepository.findByTenantId(req.user.tenantId);
      res.json({ success: true, data: settings ?? {} });
    } catch (error) {
      next(error);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const settings = await settingsRepository.upsert(req.user.tenantId, req.body);
      res.json({ success: true, data: settings });
    } catch (error) {
      next(error);
    }
  },
};
