import { env } from "./config/env.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { prisma } from "./lib/prisma.js";
import { errorHandler } from "./shared/middleware/error-handler.middleware.js";

// Routes
import authRoutes from "./modules/auth/auth.routes.js";
import productsRoutes from "./modules/products/products.routes.js";
import categoriesRoutes from "./modules/categories/categories.routes.js";
import customersRoutes from "./modules/customers/customers.routes.js";
import suppliersRoutes from "./modules/suppliers/suppliers.routes.js";
import employeesRoutes from "./modules/employees/employees.routes.js";
import salesRoutes from "./modules/sales/sales.routes.js";
import settingsRoutes from "./modules/settings/settings.routes.js";
import dashboardRoutes from "./modules/dashboard/dashboard.routes.js";
import afipRoutes from "./modules/afip/afip.routes.js";

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: env.isProduction ? env.ALLOWED_ORIGINS : true,
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));
if (!env.isProduction) app.use(morgan("dev"));

// ── Health ──────────────────────────────────────────────────────────────────
app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  } catch {
    res.status(503).json({ status: "unhealthy", timestamp: new Date().toISOString() });
  }
});

// ── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/customers", customersRoutes);
app.use("/api/suppliers", suppliersRoutes);
app.use("/api/employees", employeesRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/afip", afipRoutes);

// ── 404 ─────────────────────────────────────────────────────────────────────
app.use("{*path}", (req, res) => {
  res.status(404).json({ success: false, error: "Ruta no encontrada", path: req.originalUrl });
});

// ── Error handler (must be last) ─────────────────────────────────────────────
app.use(errorHandler);

// ── Start ────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await prisma.$connect();
    console.log("✓ DB connected");
    app.listen(env.PORT, () => {
      console.log(`✓ API running → http://localhost:${env.PORT} [${env.NODE_ENV}]`);
    });
  } catch (error) {
    console.error("✗ Failed to start:", error);
    process.exit(1);
  }
}

start();
