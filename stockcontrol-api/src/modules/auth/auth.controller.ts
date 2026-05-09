import type { Request, Response, NextFunction } from "express";
import { login } from "./use-cases/login.use-case.js";
import { register } from "./use-cases/register.use-case.js";

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await login(req.body);
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },

  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await register(req.body);
      res.status(201).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  },
};
