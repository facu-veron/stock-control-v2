import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { categoriesController } from "./categories.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", categoriesController.list as any);
router.get("/:id", categoriesController.getById as any);
router.post("/", categoriesController.create as any);
router.put("/:id", categoriesController.update as any);
router.delete("/:id", categoriesController.delete as any);

export default router;
