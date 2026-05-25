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

  // ── Usuarios ──────────────────────────────────────────────────────────────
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

  // ── Categorías ────────────────────────────────────────────────────────────
  const categoryData = [
    { name: "Ropa",                   color: "#ec4899", sortOrder: 1 },
    { name: "Calzado",                color: "#3b82f6", sortOrder: 2 },
    { name: "Accesorios",             color: "#f59e0b", sortOrder: 3 },
    { name: "Bolsos y Carteras",      color: "#8b5cf6", sortOrder: 4 },
    { name: "Bijouterie",             color: "#10b981", sortOrder: 5 },
    { name: "Ropa Interior",          color: "#f43f5e", sortOrder: 6 },
    { name: "Ropa Deportiva",         color: "#06b6d4", sortOrder: 7 },
    { name: "Temporada",              color: "#f97316", sortOrder: 8 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryData) {
    const c = await prisma.category.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: cat.name } },
      update: {},
      create: { tenantId: tenant.id, ...cat },
    });
    categories[cat.name] = c.id;
  }
  console.log(`  ✓ ${categoryData.length} categorías`);

  // ── Proveedores ───────────────────────────────────────────────────────────
  const supplierData = [
    {
      name: "Textil Buenos Aires SA",
      email: "ventas@textilba.com.ar",
      phone: "+54 11 4444-0001",
      taxId: "30-65432100-9",
      address: "Av. Belgrano 456, CABA",
      contacts: [
        { name: "Roberto Sánchez", position: "Gerente Comercial", phone: "+54 11 4444-0002", email: "r.sanchez@textilba.com.ar", isPrimary: true },
        { name: "Valeria Ríos",    position: "Administración",    phone: "+54 11 4444-0003", email: "v.rios@textilba.com.ar",    isPrimary: false },
      ],
    },
    {
      name: "Calzados del Sur SRL",
      email: "pedidos@calzadosdelsur.com.ar",
      phone: "+54 11 4555-0010",
      taxId: "30-70981234-5",
      address: "Av. Rivadavia 2300, CABA",
      contacts: [
        { name: "Marcelo Díaz",  position: "Ventas",          phone: "+54 11 4555-0011", email: "m.diaz@calzadosdelsur.com.ar",   isPrimary: true },
        { name: "Sofía Torres",  position: "Atención al cliente", phone: "+54 11 4555-0012", email: "s.torres@calzadosdelsur.com.ar", isPrimary: false },
      ],
    },
    {
      name: "Importadora Accesorios SA",
      email: "info@importadora-acc.com.ar",
      phone: "+54 11 4666-0020",
      taxId: "30-71234500-0",
      address: "Avellaneda 120, Lanús",
      contacts: [
        { name: "Natalia Gómez", position: "Representante Comercial", phone: "+54 11 4666-0021", email: "n.gomez@importadora-acc.com.ar", isPrimary: true },
      ],
    },
    {
      name: "Distribuidora Moda Norte",
      email: "ventas@modanorte.com.ar",
      phone: "+54 11 4777-0030",
      taxId: "30-68901234-6",
      address: "Av. Corrientes 800, CABA",
      contacts: [
        { name: "Pablo Herrera",  position: "Director de Ventas", phone: "+54 11 4777-0031", email: "p.herrera@modanorte.com.ar", isPrimary: true },
        { name: "Laura Méndez",   position: "Cuentas Clave",      phone: "+54 11 4777-0032", email: "l.mendez@modanorte.com.ar",  isPrimary: false },
      ],
    },
  ];

  const suppliers: Record<string, string> = {};
  for (const { contacts, ...sup } of supplierData) {
    const s = await prisma.supplier.upsert({
      where: { tenantId_name: { tenantId: tenant.id, name: sup.name } },
      update: {},
      create: { tenantId: tenant.id, ...sup },
    });
    suppliers[sup.name] = s.id;

    // Upsert de contactos: delete + recreate para evitar duplicados en re-seed
    await prisma.supplierContact.deleteMany({ where: { supplierId: s.id } });
    await prisma.supplierContact.createMany({
      data: contacts.map((c) => ({ supplierId: s.id, ...c })),
    });
  }
  console.log(`  ✓ ${supplierData.length} proveedores`);

  // ── Productos ─────────────────────────────────────────────────────────────
  const productData = [
    // Ropa
    { name: "Remera Básica Blanca",      sku: "REM-BAS-BLA-S", price: 12500,  cost: 5500,  stock: 45, minStock: 10, categoryName: "Ropa",           supplierName: "Textil Buenos Aires SA",     unit: "unidad", ivaRate: 21 },
    { name: "Remera Oversize Negra",     sku: "REM-OVR-NEG-M", price: 15900,  cost: 7200,  stock: 30, minStock: 8,  categoryName: "Ropa",           supplierName: "Textil Buenos Aires SA",     unit: "unidad", ivaRate: 21 },
    { name: "Jean Mom Celeste",          sku: "JEA-MOM-CEL-38", price: 35000, cost: 16000,  stock: 20, minStock: 5,  categoryName: "Ropa",           supplierName: "Textil Buenos Aires SA",     unit: "unidad", ivaRate: 21 },
    { name: "Campera Puffer Beige",      sku: "CAM-PUF-BEI-M", price: 55000,  cost: 28000, stock: 12, minStock: 3,  categoryName: "Ropa",           supplierName: "Distribuidora Moda Norte",   unit: "unidad", ivaRate: 21 },
    { name: "Vestido Floral Verano",     sku: "VES-FLO-VER-S", price: 28000,  cost: 12000, stock: 18, minStock: 5,  categoryName: "Ropa",           supplierName: "Distribuidora Moda Norte",   unit: "unidad", ivaRate: 21 },
    { name: "Blusa Satinada Blanca",     sku: "BLU-SAT-BLA-M", price: 19500,  cost: 8500,  stock: 25, minStock: 6,  categoryName: "Ropa",           supplierName: "Textil Buenos Aires SA",     unit: "unidad", ivaRate: 21 },
    { name: "Pantalón Lino Beige",       sku: "PAN-LIN-BEI-40", price: 24000, cost: 10500, stock: 15, minStock: 4,  categoryName: "Ropa",           supplierName: "Textil Buenos Aires SA",     unit: "unidad", ivaRate: 21 },

    // Calzado
    { name: "Zapatillas Urbanas Blancas", sku: "ZAP-URB-BLA-38", price: 42000, cost: 22000, stock: 18, minStock: 5, categoryName: "Calzado",       supplierName: "Calzados del Sur SRL",       unit: "par",    ivaRate: 21 },
    { name: "Sandalias Plataforma Negra", sku: "SAN-PLA-NEG-37", price: 28000, cost: 13500, stock: 3,  minStock: 5, categoryName: "Calzado",       supplierName: "Calzados del Sur SRL",       unit: "par",    ivaRate: 21 },
    { name: "Botas Caña Alta Marrón",    sku: "BOT-CAN-MAR-38", price: 65000,  cost: 34000, stock: 10, minStock: 3, categoryName: "Calzado",       supplierName: "Calzados del Sur SRL",       unit: "par",    ivaRate: 21 },
    { name: "Mocasines Cuero Negro",     sku: "MOC-CUE-NEG-39", price: 38000,  cost: 19000, stock: 14, minStock: 4, categoryName: "Calzado",       supplierName: "Calzados del Sur SRL",       unit: "par",    ivaRate: 21 },

    // Accesorios
    { name: "Cinturón Cuero Marrón",     sku: "CIN-CUE-MAR-M", price: 8500,   cost: 3500,  stock: 35, minStock: 10, categoryName: "Accesorios",    supplierName: "Importadora Accesorios SA",  unit: "unidad", ivaRate: 21 },
    { name: "Bufanda Lana Gris",         sku: "BUF-LAN-GRI-U", price: 6900,   cost: 2800,  stock: 40, minStock: 12, categoryName: "Accesorios",    supplierName: "Importadora Accesorios SA",  unit: "unidad", ivaRate: 21 },
    { name: "Gorra Visera Negra",        sku: "GOR-VIS-NEG-U", price: 5500,   cost: 2000,  stock: 50, minStock: 15, categoryName: "Accesorios",    supplierName: "Distribuidora Moda Norte",   unit: "unidad", ivaRate: 21 },

    // Bolsos y Carteras
    { name: "Cartera Cruzada Mini Nude", sku: "CAR-CRU-NUD-U", price: 22000,  cost: 9800,  stock: 25, minStock: 5,  categoryName: "Bolsos y Carteras", supplierName: "Importadora Accesorios SA", unit: "unidad", ivaRate: 21 },
    { name: "Mochila Urbana Cuero",      sku: "MOC-URB-CUE-U", price: 38000,  cost: 18000, stock: 8,  minStock: 3,  categoryName: "Bolsos y Carteras", supplierName: "Importadora Accesorios SA", unit: "unidad", ivaRate: 21 },
    { name: "Bolso Shopper Tela Beige",  sku: "BOL-SHO-TEL-U", price: 15000,  cost: 6500,  stock: 20, minStock: 5,  categoryName: "Bolsos y Carteras", supplierName: "Distribuidora Moda Norte",  unit: "unidad", ivaRate: 21 },

    // Bijouterie
    { name: "Collar Dorado Triple",      sku: "COL-DOR-TRI-U", price: 8900,   cost: 3200,  stock: 60, minStock: 15, categoryName: "Bijouterie",    supplierName: "Importadora Accesorios SA",  unit: "unidad", ivaRate: 21 },
    { name: "Aros Argolla Plateados",    sku: "ARO-ARG-PLA-U", price: 6500,   cost: 2100,  stock: 80, minStock: 20, categoryName: "Bijouterie",    supplierName: "Importadora Accesorios SA",  unit: "par",    ivaRate: 21 },
    { name: "Pulsera Tejida Multicolor", sku: "PUL-TEJ-MUL-U", price: 3500,   cost: 1200,  stock: 100, minStock: 25, categoryName: "Bijouterie",   supplierName: "Importadora Accesorios SA",  unit: "unidad", ivaRate: 21 },

    // Ropa Interior
    { name: "Top Deportivo Negro",       sku: "TOP-DEP-NEG-M", price: 9500,   cost: 4000,  stock: 40, minStock: 10, categoryName: "Ropa Interior", supplierName: "Textil Buenos Aires SA",    unit: "unidad", ivaRate: 21 },
    { name: "Calza Térmica Gris",        sku: "CAL-TER-GRI-M", price: 12000,  cost: 5200,  stock: 30, minStock: 8,  categoryName: "Ropa Interior", supplierName: "Textil Buenos Aires SA",    unit: "unidad", ivaRate: 21 },

    // Ropa Deportiva
    { name: "Buzo Frisa con Capucha",    sku: "BUZ-FRI-CAP-L", price: 18500,  cost: 8000,  stock: 22, minStock: 6,  categoryName: "Ropa Deportiva", supplierName: "Distribuidora Moda Norte", unit: "unidad", ivaRate: 21 },
    { name: "Jogger Algodón Gris",       sku: "JOG-ALG-GRI-M", price: 16000,  cost: 7000,  stock: 28, minStock: 7,  categoryName: "Ropa Deportiva", supplierName: "Distribuidora Moda Norte", unit: "unidad", ivaRate: 21 },
  ];

  for (const { categoryName, supplierName, ...p } of productData) {
    await prisma.product.upsert({
      where: { tenantId_sku: { tenantId: tenant.id, sku: p.sku } },
      update: {},
      create: {
        tenantId: tenant.id,
        categoryId: categories[categoryName],
        supplierId: suppliers[supplierName],
        ...p,
      },
    });
  }
  console.log(`  ✓ ${productData.length} productos`);

  // ── Clientes ──────────────────────────────────────────────────────────────
  const customerData = [
    // Consumidores finales (DNI)
    { name: "Ana Martínez",         documentType: "DNI"  as const, documentNumber: "32456789",      taxStatus: "CONSUMIDOR_FINAL"      as const, email: "ana.martinez@gmail.com",       phoneNumber: "+54 11 5555-1001", city: "Buenos Aires",  state: "Buenos Aires" },
    { name: "Laura Fernández",      documentType: "DNI"  as const, documentNumber: "28765432",      taxStatus: "CONSUMIDOR_FINAL"      as const, email: "lauraf@hotmail.com",           phoneNumber: "+54 11 5555-1002", city: "Palermo",       state: "Buenos Aires" },
    { name: "Sofía Ramos",          documentType: "DNI"  as const, documentNumber: "41234567",      taxStatus: "CONSUMIDOR_FINAL"      as const, email: "sofia.ramos@outlook.com",      phoneNumber: "+54 11 5555-1003", city: "San Isidro",    state: "Buenos Aires" },
    { name: "Valentina Cruz",       documentType: "DNI"  as const, documentNumber: "38901234",      taxStatus: "CONSUMIDOR_FINAL"      as const, email: "vale.cruz@gmail.com",          phoneNumber: "+54 11 5555-1004", city: "Vicente López", state: "Buenos Aires" },
    { name: "Camila Rojas",         documentType: "DNI"  as const, documentNumber: "44567890",      taxStatus: "CONSUMIDOR_FINAL"      as const, email: "camirojas@gmail.com",          phoneNumber: "+54 11 5555-1005", city: "Flores",        state: "Buenos Aires" },

    // Monotributistas
    { name: "Lucía Vargas",         documentType: "CUIT" as const, documentNumber: "27-35678901-3", taxStatus: "MONOTRIBUTO"           as const, email: "lucia.vargas.mod@gmail.com",   phoneNumber: "+54 11 5555-1006", city: "Quilmes",       state: "Buenos Aires" },
    { name: "Romina Acosta",        documentType: "CUIT" as const, documentNumber: "27-40123456-8", taxStatus: "MONOTRIBUTO"           as const, email: "ro.acosta.shop@gmail.com",     phoneNumber: "+54 11 5555-1007", city: "Caballito",     state: "Buenos Aires" },

    // Responsables inscriptos (B2B)
    { name: "Boutique Palermo SRL", documentType: "CUIT" as const, documentNumber: "30-71567890-4", taxStatus: "RESPONSABLE_INSCRIPTO" as const, email: "info@boutiquepalermo.com.ar",  phoneNumber: "+54 11 5555-2001", city: "Palermo",       state: "Buenos Aires", creditLimit: 500000, paymentTerms: 30, discount: 10 },
    { name: "Moda & Estilo SA",     documentType: "CUIT" as const, documentNumber: "30-68456789-2", taxStatus: "RESPONSABLE_INSCRIPTO" as const, email: "compras@modaestilo.com.ar",    phoneNumber: "+54 11 5555-2002", city: "Recoleta",      state: "Buenos Aires", creditLimit: 800000, paymentTerms: 30, discount: 8  },
    { name: "La Casita de Ropa",    documentType: "CUIT" as const, documentNumber: "30-70234567-1", taxStatus: "RESPONSABLE_INSCRIPTO" as const, email: "ventas@lacasitaderopa.com.ar", phoneNumber: "+54 11 5555-2003", city: "Belgrano",      state: "Buenos Aires", creditLimit: 300000, paymentTerms: 15, discount: 5  },
    { name: "Carlos Ruiz SA",       documentType: "CUIT" as const, documentNumber: "30-70123456-1", taxStatus: "RESPONSABLE_INSCRIPTO" as const, email: "compras@carlosruiz.com.ar",    phoneNumber: "+54 11 5555-2004", city: "Flores",        state: "Buenos Aires", creditLimit: 250000, paymentTerms: 15 },
  ];

  for (const c of customerData) {
    await prisma.customer.upsert({
      where: {
        tenantId_documentType_documentNumber: {
          tenantId: tenant.id,
          documentType: c.documentType,
          documentNumber: c.documentNumber,
        },
      },
      update: {},
      create: { tenantId: tenant.id, ...c },
    });
  }
  console.log(`  ✓ ${customerData.length} clientes`);

  // ── Tenant Settings ───────────────────────────────────────────────────────
  await prisma.tenantSettings.upsert({
    where: { tenantId: tenant.id },
    update: { pricesIncludeTax: true },
    create: {
      tenantId: tenant.id,
      pricesIncludeTax: true,
    },
  });
  console.log(`  ✓ TenantSettings (pricesIncludeTax: true)`);

  console.log("\n✅ Seed completado.");
  console.log("   Admin:    " + process.env.SEED_ADMIN_EMAIL    + " / " + process.env.SEED_ADMIN_PASSWORD);
  console.log("   Empleado: " + process.env.SEED_EMPLOYEE_EMAIL + " / " + process.env.SEED_EMPLOYEE_PASSWORD);
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
