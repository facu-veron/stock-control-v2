import { prisma } from "../../../lib/prisma.js";
import { AppError } from "../../../shared/errors/app-error.js";
import { salesRepository } from "../../sales/sales.repository.js";
import { generateQRDataUri, type QRInvoiceData } from "../infrastructure/qr.generator.js";
import { generateInvoicePdf, type InvoicePdfData } from "../infrastructure/pdf.generator.js";
import { sendInvoiceEmail } from "../infrastructure/email.service.js";
import { resolveDocTipo, resolveDocNro } from "../domain/invoice-validator.js";
import { MONEDA } from "../domain/afip.types.js";

/** Resultado del post-procesamiento */
export interface ProcessInvoiceResult {
  pdfGenerated: boolean;
  emailSent: boolean;
  emailId?: string;
}

/**
 * Post-procesamiento de una factura electrónica autorizada.
 *
 * Se ejecuta después de que issueInvoice obtiene el CAE exitosamente.
 * Genera el QR ARCA, el PDF de la factura, y envía el email al cliente.
 *
 * Este proceso es best-effort: si falla el PDF o el email, no se revierte
 * la factura (el CAE ya fue emitido por AFIP).
 */
export async function processInvoice(
  saleId: string,
  tenantId: string,
): Promise<ProcessInvoiceResult> {
  // 1. Cargar la venta con todos los datos necesarios
  const sale = await salesRepository.findById(saleId, tenantId);
  if (!sale) throw AppError.notFound("Venta");

  if (!sale.cae || !sale.caeVto || !sale.cbteNro) {
    throw AppError.badRequest(
      "La venta no tiene CAE asignado — emita la factura primero",
      "NO_CAE",
    );
  }

  // 2. Cargar datos del tenant
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      name: true,
      legalName: true,
      cuit: true,
      taxCondition: true,
      taxId: true,
      businessStartDate: true,
      address: true,
      addressNumber: true,
      addressFloor: true,
      locality: true,
      province: true,
      postalCode: true,
      email: true,
    },
  });
  if (!tenant) throw AppError.notFound("Tenant");

  // 3. Generar QR
  const cuitNum = parseInt(tenant.cuit.replace(/[-\s]/g, ""), 10);
  const docTipo = resolveDocTipo(sale.customer?.documentType ?? null);
  const docNro = resolveDocNro(sale.customer?.documentNumber, docTipo);

  const qrData: QRInvoiceData = {
    fecha: sale.saleDate,
    cuit: cuitNum,
    ptoVta: sale.ptoVta,
    tipoCmp: sale.cbteTipo,
    nroCmp: sale.cbteNro,
    importe: Number(sale.grandTotal),
    moneda: MONEDA.PESOS.id,
    ctz: MONEDA.PESOS.cotiz,
    tipoDocRec: docTipo,
    nroDocRec: docNro,
    codAut: sale.cae,
  };

  const qrDataUri = await generateQRDataUri(qrData);

  // 4. Generar PDF
  let pdfBuffer: Buffer;
  try {
    const pdfData = buildPdfData(sale, tenant, qrDataUri);
    pdfBuffer = await generateInvoicePdf(pdfData);
  } catch (error) {
    console.error("[processInvoice] Error generando PDF:", error);
    return { pdfGenerated: false, emailSent: false };
  }

  // 5. Enviar email (si el cliente tiene email)
  let emailSent = false;
  let emailId: string | undefined;

  if (sale.customer?.email) {
    const comprobanteDesc = formatComprobanteDesc(sale.cbteTipo, sale.ptoVta, sale.cbteNro);
    const result = await sendInvoiceEmail({
      to: sale.customer.email,
      customerName: sale.customer.name,
      emisorName: tenant.legalName ?? tenant.name,
      comprobanteDesc,
      total: formatCurrency(Number(sale.grandTotal)),
      pdfBuffer,
      pdfFilename: `${comprobanteDesc.toLowerCase().replace(/\s+/g, "-")}.pdf`,
    });
    emailSent = result.sent;
    emailId = result.id;
  }

  return {
    pdfGenerated: true,
    emailSent,
    emailId,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function buildPdfData(
  sale: NonNullable<Awaited<ReturnType<typeof salesRepository.findById>>>,
  tenant: {
    name: string;
    legalName: string | null;
    cuit: string;
    taxCondition: string;
    taxId: string | null;
    businessStartDate: Date | null;
    address: string | null;
    addressNumber: string | null;
    addressFloor: string | null;
    locality: string | null;
    province: string | null;
    postalCode: string | null;
  },
  qrDataUri: string,
): InvoicePdfData {
  const domicilio = [
    tenant.address,
    tenant.addressNumber,
    tenant.addressFloor,
    tenant.locality,
    tenant.province,
    tenant.postalCode,
  ]
    .filter(Boolean)
    .join(", ");

  const cbteLetra = getCbteLetra(sale.cbteTipo);
  const cbteTipoLabel = getCbteTipoLabel(sale.cbteTipo);

  return {
    emisor: {
      razonSocial: tenant.legalName ?? tenant.name,
      cuit: formatCuit(tenant.cuit),
      condicionIva: TAX_CONDITION_LABELS[tenant.taxCondition] ?? tenant.taxCondition,
      domicilio: domicilio || "—",
      inicioActividades: tenant.businessStartDate
        ? new Date(tenant.businessStartDate).toLocaleDateString("es-AR")
        : undefined,
      iibb: tenant.taxId ?? undefined,
    },
    comprobante: {
      tipo: cbteTipoLabel,
      letra: cbteLetra,
      ptoVta: sale.ptoVta,
      cbteNro: sale.cbteNro!,
      fecha: new Date(sale.saleDate).toLocaleDateString("es-AR"),
      cae: sale.cae!,
      caeVto: new Date(sale.caeVto!).toLocaleDateString("es-AR"),
    },
    receptor: {
      nombre: sale.customer?.name ?? "Consumidor Final",
      documento: sale.customer?.documentNumber
        ? `${sale.customer.documentType ?? ""} ${sale.customer.documentNumber}`
        : "—",
      condicionIva: sale.customer?.taxStatus
        ? (TAX_CONDITION_LABELS[sale.customer.taxStatus] ?? sale.customer.taxStatus)
        : "Consumidor Final",
      domicilio: sale.customer?.address ?? undefined,
    },
    items: sale.items.map((item) => ({
      descripcion: item.productName,
      cantidad: item.quantity,
      precioUnitario: Number(item.unitPrice),
      ivaRate: Number(item.ivaRate ?? 21),
      subtotal: Number(item.lineTotal),
    })),
    totales: {
      subtotal: Number(sale.subtotal),
      iva: Number(sale.taxTotal ?? 0),
      total: Number(sale.grandTotal),
    },
    qrDataUri,
    moneda: { simbolo: "$", codigo: "ARS" },
  };
}

const TAX_CONDITION_LABELS: Record<string, string> = {
  RESPONSABLE_INSCRIPTO: "IVA Responsable Inscripto",
  MONOTRIBUTO: "Responsable Monotributo",
  EXENTO: "IVA Sujeto Exento",
  CONSUMIDOR_FINAL: "Consumidor Final",
};

function getCbteLetra(cbteTipo: number): string {
  if ([1, 2, 3].includes(cbteTipo)) return "A";
  if ([6, 7, 8].includes(cbteTipo)) return "B";
  if ([11, 12, 13].includes(cbteTipo)) return "C";
  return "";
}

function getCbteTipoLabel(cbteTipo: number): string {
  const labels: Record<number, string> = {
    1: "FACTURA A",
    2: "NOTA DE DÉBITO A",
    3: "NOTA DE CRÉDITO A",
    6: "FACTURA B",
    7: "NOTA DE DÉBITO B",
    8: "NOTA DE CRÉDITO B",
    11: "FACTURA C",
    12: "NOTA DE DÉBITO C",
    13: "NOTA DE CRÉDITO C",
  };
  return labels[cbteTipo] ?? "COMPROBANTE";
}

function formatComprobanteDesc(cbteTipo: number, ptoVta: number, cbteNro: number): string {
  const label = getCbteTipoLabel(cbteTipo);
  return `${label} ${String(ptoVta).padStart(5, "0")}-${String(cbteNro).padStart(8, "0")}`;
}

function formatCuit(cuit: string): string {
  const cleaned = cuit.replace(/[-\s]/g, "");
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 2)}-${cleaned.slice(2, 10)}-${cleaned.slice(10)}`;
  }
  return cuit;
}

function formatCurrency(value: number): string {
  return `$ ${value.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
