import { prisma } from "../../../lib/prisma.js";
import { AppError } from "../../../shared/errors/app-error.js";
import {
  type AccessTicket,
  type AfipEnvironment,
  type FECAERequest,
  type FECAEDetRequest,
  type AlicIva,
  ivaRateToAfipId,
  MONEDA,
} from "../domain/afip.types.js";
import {
  resolveCondicionIvaReceptor,
  resolveDocTipo,
  resolveDocNro,
  requiresAfipRegistration,
} from "../domain/invoice-validator.js";
import { WsfeClient } from "../infrastructure/wsfe.client.js";
import { authenticateAfip } from "./authenticate.use-case.js";
import { afipRepository } from "../afip.repository.js";
import { salesRepository } from "../../sales/sales.repository.js";

/** Datos de la venta necesarios para emitir la factura electrónica */
export interface InvoiceInput {
  saleId: string;
  tenantId: string;
}

/** Resultado de la emisión */
export interface InvoiceResult {
  success: boolean;
  cae?: string;
  caeVto?: Date;
  cbteNro?: number;
  errors?: string[];
}

/**
 * Emite una factura electrónica ante ARCA para una venta existente.
 *
 * Flujo:
 * 1. Cargar la venta con items y cliente
 * 2. Verificar que el comprobante requiere registro en AFIP
 * 3. Obtener token de autenticación (WSAA)
 * 4. Obtener CUIT del tenant y crear cliente WSFEv1
 * 5. Consultar último comprobante autorizado para calcular el próximo número
 * 6. Construir el request FECAESolicitar con alícuotas IVA agrupadas
 * 7. Enviar a ARCA y procesar la respuesta
 * 8. Actualizar la venta con CAE, número de comprobante y estado
 */
export async function issueInvoice(input: InvoiceInput): Promise<InvoiceResult> {
  const { saleId, tenantId } = input;

  // 1. Cargar la venta completa
  const sale = await salesRepository.findById(saleId, tenantId);
  if (!sale) {
    throw AppError.notFound("Venta");
  }

  // 2. Verificar que necesita AFIP
  if (!requiresAfipRegistration(sale.cbteTipo)) {
    // Es un Ticket — no se registra en AFIP
    await salesRepository.updateAfipData(saleId, tenantId, {
      afipStatus: "TICKET",
    });
    return { success: true };
  }

  // 3. Verificar que no se haya emitido ya
  if (sale.cae) {
    throw AppError.conflict(
      "Esta venta ya tiene un CAE asignado",
      "INVOICE_ALREADY_ISSUED",
    );
  }

  // 4. Obtener token WSAA
  const ticket = await authenticateAfip(tenantId);

  // 5. Obtener CUIT y entorno del tenant
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { cuit: true, mode: true },
  });
  if (!tenant) throw AppError.notFound("Tenant");

  const cuit = parseCuit(tenant.cuit);
  const environment = tenant.mode as AfipEnvironment;
  const wsfe = new WsfeClient(environment, cuit);

  // 6. Obtener próximo número de comprobante
  const ultimoCbte = await wsfe.getUltimoComprobante(
    ticket,
    sale.ptoVta,
    sale.cbteTipo,
  );
  const nextCbteNro = ultimoCbte + 1;

  // 7. Construir request
  const fecaeRequest = buildFECAERequest(sale, nextCbteNro, ticket);

  // 8. Enviar a ARCA
  try {
    const response = await wsfe.solicitarCAE(ticket, fecaeRequest);
    const det = response.FeDetResp.FECAEDetResponse[0];

    if (!det) {
      throw AppError.badRequest(
        "Respuesta AFIP vacía — sin detalle de comprobante",
        "WSFE_EMPTY_RESPONSE",
      );
    }

    if (det.Resultado === "A") {
      // Aprobado
      const caeVto = parseAfipDate(det.CAEFchVto);

      await salesRepository.updateAfipData(saleId, tenantId, {
        cae: det.CAE,
        caeVto,
        cbteNro: det.CbteDesde,
        afipStatus: "AUTHORIZED",
        status: "COMPLETED",
      });

      return {
        success: true,
        cae: det.CAE,
        caeVto,
        cbteNro: det.CbteDesde,
      };
    } else {
      // Rechazado
      const obs = det.Observaciones?.Obs;
      const obsList = obs ? (Array.isArray(obs) ? obs : [obs]) : [];
      const errorMessages = obsList.map((o) => `[${o.Code}] ${o.Msg}`);

      await salesRepository.updateAfipData(saleId, tenantId, {
        afipStatus: "REJECTED",
        afipError: errorMessages.join("; "),
      });

      return {
        success: false,
        errors: errorMessages,
      };
    }
  } catch (error) {
    // Error de comunicación o AFIP — guardar el error en la venta
    if (error instanceof AppError && error.code !== "WSFE_AFIP_ERROR") {
      throw error;
    }

    const errorMsg = error instanceof Error ? error.message : "Error desconocido";
    await salesRepository.updateAfipData(saleId, tenantId, {
      afipStatus: "ERROR",
      afipError: errorMsg,
    });

    throw error;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers internos
// ─────────────────────────────────────────────────────────────────────────────

function buildFECAERequest(
  sale: NonNullable<Awaited<ReturnType<typeof salesRepository.findById>>>,
  cbteNro: number,
  _ticket: AccessTicket,
): FECAERequest {
  const cbteFch = formatAfipDate(sale.saleDate);

  // Resolver datos del cliente
  const customer = sale.customer;
  const docTipo = resolveDocTipo(customer?.documentType ?? null);
  const docNro = resolveDocNro(customer?.documentNumber, docTipo);

  // Agrupar alícuotas IVA de los items
  const ivaGroups = groupIvaAliquots(sale.items);

  // Calcular importes
  const impNeto = roundAfip(Number(sale.subtotal));
  const impIVA = roundAfip(Number(sale.taxTotal ?? 0));
  const impTotal = roundAfip(Number(sale.grandTotal));

  const detRequest: FECAEDetRequest = {
    Concepto: 1, // Productos
    DocTipo: docTipo,
    DocNro: docNro,
    CbteDesde: cbteNro,
    CbteHasta: cbteNro,
    CbteFch: cbteFch,
    ImpTotal: impTotal,
    ImpTotConc: 0, // No gravado
    ImpNeto: impNeto,
    ImpOpEx: 0, // Operaciones exentas
    ImpIVA: impIVA,
    ImpTrib: 0, // Sin tributos adicionales
    MonId: MONEDA.PESOS.id,
    MonCotiz: MONEDA.PESOS.cotiz,
  };

  // Solo incluir array de IVA si hay alícuotas (Factura A y B lo requieren)
  if (ivaGroups.length > 0) {
    detRequest.Iva = { AlicIva: ivaGroups };
  }

  return {
    FeCabReq: {
      CantReg: 1,
      PtoVta: sale.ptoVta,
      CbteTipo: sale.cbteTipo,
    },
    FeDetReq: {
      FECAEDetRequest: [detRequest],
    },
  };
}

/**
 * Agrupa los items de la venta por alícuota IVA para armar el array AlicIva.
 *
 * AFIP requiere que cada alícuota aparezca una sola vez con:
 * - BaseImp: suma de netos gravados a esa alícuota
 * - Importe: suma del IVA correspondiente
 */
function groupIvaAliquots(
  items: { ivaRate: unknown; lineTotal: unknown }[],
): AlicIva[] {
  const groups = new Map<number, { base: number; iva: number }>();

  for (const item of items) {
    const rate = Number(item.ivaRate ?? 21);
    const lineTotal = Number(item.lineTotal);

    const existing = groups.get(rate) ?? { base: 0, iva: 0 };
    existing.base += lineTotal;
    existing.iva += lineTotal * (rate / 100);
    groups.set(rate, existing);
  }

  return Array.from(groups.entries()).map(([rate, { base, iva }]) => ({
    Id: ivaRateToAfipId(rate),
    BaseImp: roundAfip(base),
    Importe: roundAfip(iva),
  }));
}

/** Parsea el CUIT string a número, quitando guiones */
function parseCuit(cuit: string): number {
  const cleaned = cuit.replace(/[-\s]/g, "");
  const num = parseInt(cleaned, 10);
  if (isNaN(num)) {
    throw AppError.badRequest("CUIT del tenant inválido", "INVALID_TENANT_CUIT");
  }
  return num;
}

/** Formatea una fecha como YYYYMMDD para AFIP */
function formatAfipDate(date: Date): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

/** Parsea una fecha YYYYMMDD de AFIP a Date */
function parseAfipDate(dateStr: string): Date {
  const year = parseInt(dateStr.substring(0, 4), 10);
  const month = parseInt(dateStr.substring(4, 6), 10) - 1;
  const day = parseInt(dateStr.substring(6, 8), 10);
  return new Date(year, month, day);
}

/** Redondea a 2 decimales como requiere AFIP */
function roundAfip(value: number): number {
  return Math.round(value * 100) / 100;
}
