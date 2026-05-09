import { Router } from "express";
import { authenticate, requireAdmin } from "../../shared/middleware/auth.middleware.js";
import { employeesController } from "./employees.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", employeesController.list as any);
router.get("/:id", employeesController.getById as any);

// Solo admins pueden crear, modificar y desactivar empleados
router.post("/", requireAdmin as any, employeesController.create as any);
router.put("/:id", requireAdmin as any, employeesController.update as any);
router.patch("/:id/deactivate", requireAdmin as any, employeesController.deactivate as any);

export default router;
