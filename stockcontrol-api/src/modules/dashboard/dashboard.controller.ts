import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { dashboardRepository } from "./dashboard.repository.js";

export const dashboardController = {
  async getSummary(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const summary = await dashboardRepository.getSummary(req.user.tenantId);
      res.json({ success: true, data: summary });
    } catch (error) {
      next(error);
    }
  },
};
