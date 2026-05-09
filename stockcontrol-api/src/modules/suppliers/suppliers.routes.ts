import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { suppliersController } from "./suppliers.controller.js";

const router = Router();

router.use(authenticate as any);

router.get("/", suppliersController.list as any);
router.get("/:id", suppliersController.getById as any);
router.post("/", suppliersController.create as any);
router.put("/:id", suppliersController.update as any);
router.delete("/:id", suppliersController.delete as any);

// Contacts (nested resource)
router.post("/:id/contacts", suppliersController.createContact as any);
router.delete("/:id/contacts/:contactId", suppliersController.deleteContact as any);

export default router;
