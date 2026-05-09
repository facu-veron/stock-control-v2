import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashSync } from "bcryptjs";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ── Tenant ────────────────────────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { cuit: "30-71234567-8" },
    update: {},
    create: {
      name: "Demo Store",
      cuit: "30-71234567-8",
    },
  });
  console.log(`  ✓ Tenant: ${tenant.name} (${tenant.id})`);

  // ── Admin ─────────────────────────────────────────────────────────────────
  const admin = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: process.env.SEED_ADMIN_EMAIL! } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Admin",
      email: process.env.SEED_ADMIN_EMAIL!,
      password: hashSync(process.env.SEED_ADMIN_PASSWORD!, 12),
      role: "ADMIN",
    },
  });
  console.log(`  ✓ Admin:    ${admin.email}`);

  // ── Empleado ──────────────────────────────────────────────────────────────
  const employee = await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: process.env.SEED_EMPLOYEE_EMAIL! } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "Empleado",
      email: process.env.SEED_EMPLOYEE_EMAIL!,
      password: hashSync(process.env.SEED_EMPLOYEE_PASSWORD!, 12),
      role: "EMPLOYEE",
    },
  });
  console.log(`  ✓ Empleado: ${employee.email}`);

  console.log("\n✅ Seed completado.");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
