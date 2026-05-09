import { AppError } from "../../../shared/errors/app-error.js";
import type { AccessTicket, AfipEnvironment } from "../domain/afip.types.js";
import { WsaaClient } from "../infrastructure/wsaa.client.js";
import { afipRepository } from "../afip.repository.js";

/** Margen de seguridad antes de que expire el token (5 minutos) */
const TOKEN_EXPIRY_MARGIN_MS = 5 * 60 * 1000;

/**
 * Obtiene un AccessTicket válido para el tenant.
 *
 * Si hay un token cacheado en la DB que aún no expiró, lo devuelve.
 * Si no, solicita uno nuevo al WSAA y lo guarda.
 */
export async function authenticateAfip(tenantId: string): Promise<AccessTicket> {
  // 1. Obtener credenciales del tenant
  const credentials = await afipRepository.findCredentials(tenantId);
  if (!credentials) {
    throw AppError.badRequest(
      "No hay credenciales AFIP configuradas para este tenant. Suba certificado y clave privada primero.",
      "AFIP_NO_CREDENTIALS",
    );
  }

  // 2. Verificar si hay un token válido en cache
  const cachedToken = await afipRepository.findToken(credentials.id);

  if (cachedToken && !isTokenExpired(cachedToken.expirationTime)) {
    return {
      token: cachedToken.token,
      sign: cachedToken.sign,
      generationTime: cachedToken.generationTime,
      expirationTime: cachedToken.expirationTime,
      rawXml: cachedToken.rawXml ?? undefined,
    };
  }

  // 3. Obtener entorno AFIP del tenant
  const mode = await afipRepository.getTenantAfipMode(tenantId);
  const environment = mode as AfipEnvironment;

  // 4. Solicitar nuevo token al WSAA
  const wsaaClient = new WsaaClient(environment);
  const ticket = await wsaaClient.authenticate({
    certPem: credentials.certPem,
    keyPem: credentials.keyPem,
  });

  // 5. Guardar en DB
  await afipRepository.upsertToken(credentials.id, ticket);

  return ticket;
}

/**
 * Verifica si un token está expirado o a punto de expirar.
 */
function isTokenExpired(expirationTime: Date): boolean {
  return expirationTime.getTime() - TOKEN_EXPIRY_MARGIN_MS < Date.now();
}
