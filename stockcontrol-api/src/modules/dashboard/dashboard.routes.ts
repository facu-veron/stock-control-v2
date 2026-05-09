import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { dashboardController } from "./dashboard.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", dashboardController.getSummary as any);

export default router;
