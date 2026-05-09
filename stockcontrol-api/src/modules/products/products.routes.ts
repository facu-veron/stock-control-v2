import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { productsController } from "./products.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", productsController.list as any);
router.get("/:id", productsController.getById as any);
router.post("/", productsController.create as any);
router.put("/:id", productsController.update as any);
router.delete("/:id", productsController.delete as any);

export default router;
