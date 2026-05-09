import { AppError } from "../../../shared/errors/app-error.js";
import { prisma } from "../../../lib/prisma.js";
import type { AfipEnvironment } from "../domain/afip.types.js";
import { WsfeClient } from "../infrastructure/wsfe.client.js";
import { authenticateAfip } from "./authenticate.use-case.js";
import { afipRepository } from "../afip.repository.js";

/**
 * Sincroniza los puntos de venta del tenant desde ARCA.
 *
 * Flujo:
 * 1. Autenticarse contra WSAA
 * 2. Consultar FEParamGetPtosVenta en WSFEv1
 * 3. Upsert en la tabla AfipPointOfSale
 * 4. Retornar los puntos de venta sincronizados
 */
export async function syncPointsOfSale(tenantId: string) {
  // 1. Autenticar
  const ticket = await authenticateAfip(tenantId);

  // 2. Obtener CUIT y entorno del tenant
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { cuit: true, mode: true },
  });
  if (!tenant) throw AppError.notFound("Tenant");

  const cuit = parseInt(tenant.cuit.replace(/[-\s]/g, ""), 10);
  if (isNaN(cuit)) {
    throw AppError.badRequest("CUIT del tenant inválido", "INVALID_TENANT_CUIT");
  }

  const environment = tenant.mode as AfipEnvironment;
  const wsfe = new WsfeClient(environment, cuit);

  // 3. Consultar puntos de venta
  const puntosVenta = await wsfe.getPuntosVenta(ticket);

  // 4. Transformar y sincronizar
  const points = puntosVenta.map((pv) => ({
    ptoVta: pv.Nro,
    description: pv.EmisionTipo,
    active: pv.Bloqueado === "N" && !pv.FchBaja,
  }));

  await afipRepository.syncPointsOfSale(tenantId, points);

  // 5. Retornar los puntos actualizados
  return afipRepository.findPointsOfSale(tenantId);
}
