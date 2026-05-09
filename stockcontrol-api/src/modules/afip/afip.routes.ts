import { Router } from "express";
import { authenticate } from "../../shared/middleware/auth.middleware.js";
import { afipController } from "./afip.controller.js";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { Response, NextFunction } from "express";

const router = Router();

// Todas las rutas requieren autenticación
router.use(authenticate as any);

/** Middleware: solo ADMIN puede gestionar credenciales AFIP */
function adminOnly(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  if (req.user.role !== "ADMIN") {
    return next(AppError.forbidden("Solo administradores pueden gestionar AFIP"));
  }
  next();
}

// Estado general (cualquier usuario autenticado)
router.get("/status", afipController.getStatus as any);
router.get("/points-of-sale", afipController.getPointsOfSale as any);

// Gestión de credenciales (solo ADMIN)
router.get("/credentials", adminOnly as any, afipController.getCredentials as any);
router.post("/credentials", adminOnly as any, afipController.uploadCredentials as any);
router.delete("/credentials", adminOnly as any, afipController.deleteCredentials as any);

// Probar autenticación (solo ADMIN)
router.post("/test-auth", adminOnly as any, afipController.testAuth as any);

// Debug: generar CMS sin enviarlo (solo ADMIN, solo para diagnóstico)
router.post("/debug-cms", adminOnly as any, afipController.debugCms as any);

// Facturación electrónica (cualquier usuario autenticado)
router.post("/invoice", afipController.emitInvoice as any);
router.post("/reprocess", afipController.reprocessInvoice as any);

// Sincronizar puntos de venta desde ARCA (solo ADMIN)
router.post("/sync-points-of-sale", adminOnly as any, afipController.syncPointsOfSale as any);

export default router;
