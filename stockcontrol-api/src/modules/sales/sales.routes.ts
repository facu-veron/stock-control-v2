import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { salesController } from "./sales.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", salesController.list as any);
router.get("/:id", salesController.getById as any);
router.post("/", salesController.create as any);

export default router;
