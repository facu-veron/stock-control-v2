import { Router } from "express";
import { authenticate, requireAdmin } from "../../shared/middleware/auth.middleware.js";
import { settingsController } from "./settings.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", settingsController.get as any);
router.put("/", requireAdmin as any, settingsController.update as any);

export default router;
