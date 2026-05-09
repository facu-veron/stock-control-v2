import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { customersController } from "./customers.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", customersController.list as any);
router.get("/:id", customersController.getById as any);
router.post("/", customersController.create as any);
router.put("/:id", customersController.update as any);

export default router;
