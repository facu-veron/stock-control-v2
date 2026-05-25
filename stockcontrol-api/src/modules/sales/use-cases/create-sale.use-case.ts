import { prisma } from "../../../lib/prisma.js";
import { AppError } from "../../../shared/errors/app-error.js";
import type { TenantContext } from "../../../shared/types/index.js";
import { salesRepository } from "../sales.repository.js";
import { validateInvoiceType, getIvaRate, type InvoiceTypeUI } from "../sales.types.js";
import { issueInvoice } from "../../afip/use-cases/issue-invoice.use-case.js";
import { processInvoice } from "../../afip/use-cases/process-invoice.use-case.js";

interface SaleItemInput {
  productId: string;
  quantity: number;
  unitPrice?: number;   // si no viene, se usa el precio del producto
  discount?: number;
  ivaRate?: number;
}

interface CreateSaleInput {
  customerId?: string;
  posId?: string;
  ptoVta: number;
  invoiceType: InvoiceTypeUI;
  items: SaleItemInput[];
  currencyId?: string;
  exchangeRate?: number;
  notes?: string;
}

export async function createSale(input: CreateSaleInput, ctx: TenantContext) {
  const { tenantId, userId } = ctx;

  // 1. Validar y cargar productos — una sola query con todos los IDs
  const productIds = input.items.map(i => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, tenantId, active: true },
  });

  if (products.length !== productIds.length) {
    const found = new Set(products.map(p => p.id));
    const missing = productIds.filter(id => !found.has(id));
    throw AppError.badRequest(
      `Productos no encontrados o inactivos: ${missing.join(", ")}`,
      "INVALID_PRODUCTS",
    );
  }

  // 2. Validar cliente y condición fiscal si el comprobante lo requiere
  let customer = null;
  if (input.customerId) {
    customer = await prisma.customer.findFirst({ where: { id: input.customerId, tenantId } });
    if (!customer) throw AppError.notFound("Cliente");
  }

  validateInvoiceType(input.invoiceType, customer?.taxStatus ?? null);

  // 3. Leer configuración de precios del tenant
  const settings = await prisma.tenantSettings.findUnique({
    where: { tenantId },
    select: { pricesIncludeTax: true },
  });
  const pricesIncludeTax = settings?.pricesIncludeTax ?? false;

  // 4. Calcular líneas de la venta
  const productMap = new Map(products.map(p => [p.id, p]));

  let subtotal = 0;
  let taxTotal = 0;

  const items = input.items.map(item => {
    const product = productMap.get(item.productId)!;
    const unitPrice = item.unitPrice ?? Number(product.price);
    const ivaRate = getIvaRate(item.ivaRate ?? Number(product.ivaRate ?? 21));
    const discountFactor = item.discount ? (1 - item.discount / 100) : 1;

    // Cuando los precios YA incluyen IVA, extraemos la base neta (base imponible).
    // lineTotal es siempre neto → AFIP usa lineTotal como BaseImp directamente.
    // grandTotal = subtotal + taxTotal = precio bruto original (lo que paga el cliente).
    const netUnitPrice = pricesIncludeTax
      ? unitPrice / (1 + ivaRate / 100)
      : unitPrice;

    const lineTotal = netUnitPrice * item.quantity * discountFactor;
    const lineTax = lineTotal * (ivaRate / 100);

    subtotal += lineTotal;
    taxTotal += lineTax;

    return {
      productId: product.id,
      productName: product.name,
      skuSnapshot: product.sku ?? undefined,
      quantity: item.quantity,
      unitPrice,
      unitCost: product.cost ? Number(product.cost) : undefined,
      discount: item.discount,
      ivaRate,
      lineTotal,
    };
  });

  const grandTotal = subtotal + taxTotal;

  // 5. Determinar cbteTipo numérico
  const INVOICE_TYPE_MAP: Record<InvoiceTypeUI, number> = {
    FACTURA_A: 1,
    FACTURA_B: 6,
    FACTURA_C: 11,
    TICKET: 0,
  };

  // 6. Crear la venta — el estado AFIP se gestiona por separado
  const sale = await salesRepository.create({
    tenantId,
    employeeId: userId,
    customerId: input.customerId,
    posId: input.posId,
    ptoVta: input.ptoVta,
    cbteTipo: INVOICE_TYPE_MAP[input.invoiceType],
    subtotal,
    taxTotal,
    grandTotal,
    currencyId: input.currencyId,
    exchangeRate: input.exchangeRate,
    notes: input.notes,
    status: "CONFIRMED",
    paymentStatus: "PENDING",
    saleDate: new Date(),
    items,
  });

  // 7. Actualizar número de venta y descontar stock
  const saleNumber = await salesRepository.getNextSaleNumber(tenantId);

  await Promise.all([
    salesRepository.updateAfipData(sale.id, tenantId, { saleNumber }),
    ...input.items.map(item =>
      prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      }),
    ),
    ...input.items.map(item => {
      const product = productMap.get(item.productId)!;
      return prisma.stockMovement.create({
        data: {
          tenantId,
          productId: item.productId,
          userId,
          type: "SALE",
          quantity: -item.quantity,
          stockBefore: product.stock,
          stockAfter: product.stock - item.quantity,
          reference: sale.id,
        },
      });
    }),
  ]);

  // 8. Emitir factura electrónica (si no es Ticket y hay credenciales AFIP)
  //    Se ejecuta de forma asíncrona — no bloquea la respuesta de la venta.
  //    Si falla, la venta queda en CONFIRMED y se puede reintentar desde /api/afip/invoice.
  emitInvoiceAsync(sale.id, tenantId);

  return { ...sale, saleNumber };
}

/**
 * Emite la factura electrónica y genera QR + PDF + email en background.
 * No lanza errores al caller — loguea y deja afipStatus/afipError en la venta.
 */
async function emitInvoiceAsync(saleId: string, tenantId: string): Promise<void> {
  try {
    const result = await issueInvoice({ saleId, tenantId });

    if (result.success && result.cae) {
      // Post-procesamiento: QR + PDF + Email
      try {
        await processInvoice(saleId, tenantId);
      } catch (error) {
        console.error(`[emitInvoiceAsync] Error en post-procesamiento (sale=${saleId}):`, error);
      }
    }
  } catch (error) {
    // El error ya queda guardado en afipStatus/afipError por issueInvoice
    console.error(`[emitInvoiceAsync] Error emitiendo factura (sale=${saleId}):`, error);
  }
}
