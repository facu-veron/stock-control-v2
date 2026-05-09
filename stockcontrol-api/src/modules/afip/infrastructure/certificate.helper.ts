import forge from "node-forge";
import { AppError } from "../../../shared/errors/app-error.js";

/**
 * Normaliza un PEM (certificado o clave privada) para que tenga el formato
 * correcto con saltos de línea cada 64 caracteres.
 */
export function normalizePem(pem: string): string {
  // Detectar tipo de PEM
  const certMatch = pem.match(
    /-----BEGIN (CERTIFICATE|RSA PRIVATE KEY|PRIVATE KEY)-----([\s\S]*?)-----END \1-----/,
  );
  if (!certMatch) {
    throw AppError.badRequest("Formato PEM inválido", "INVALID_PEM");
  }

  const type = certMatch[1];
  // Extraer solo el contenido base64, sin headers ni whitespace
  const base64 = certMatch[2].replace(/\s/g, "");

  // Reformatear con líneas de 64 caracteres
  const lines = base64.match(/.{1,64}/g) ?? [];

  return `-----BEGIN ${type}-----\n${lines.join("\n")}\n-----END ${type}-----\n`;
}

/**
 * Genera el XML del TRA (Ticket de Requerimiento de Acceso) para WSAA.
 *
 * El TRA tiene una validez de generationTime - 10min a expirationTime + 10min.
 * Usamos una ventana de ±10 minutos para tolerar diferencias de reloj.
 */
export function buildTRA(service: string): string {
  const now = new Date();
  const generationTime = new Date(now.getTime() - 10 * 60 * 1000); // -10 min
  const expirationTime = new Date(now.getTime() + 10 * 60 * 1000); // +10 min

  const formatDate = (d: Date) => {
    // Convertir a hora Argentina (UTC-3) para que el offset -03:00 sea correcto
    const arg = new Date(d.getTime() - 3 * 60 * 60 * 1000);
    return arg.toISOString().replace(/\.\d{3}Z$/, "-03:00");
  };

  return [
    '<?xml version="1.0" encoding="UTF-8" ?>',
    '<loginTicketRequest version="1.0">',
    "  <header>",
    `    <uniqueId>${Math.floor(Date.now() / 1000)}</uniqueId>`,
    `    <generationTime>${formatDate(generationTime)}</generationTime>`,
    `    <expirationTime>${formatDate(expirationTime)}</expirationTime>`,
    "  </header>",
    `  <service>${service}</service>`,
    "</loginTicketRequest>",
  ].join("\n");
}

/**
 * Firma el TRA con CMS (PKCS#7 / SignedData) usando el certificado y clave
 * privada del contribuyente.
 *
 * Usa node-forge para construir un PKCS#7 SignedData correcto que AFIP acepta.
 * Retorna el CMS en formato base64 (sin headers PEM).
 */
export function signTRA(
  traXml: string,
  certPem: string,
  keyPem: string,
): string {
  try {
    // Normalizar PEM para asegurar formato correcto (line endings, line length)
    const normalizedCert = normalizePem(certPem);
    const normalizedKey = normalizePem(keyPem);

    const cert = forge.pki.certificateFromPem(normalizedCert);
    const key = forge.pki.privateKeyFromPem(normalizedKey);

    const p7 = forge.pkcs7.createSignedData();
    p7.content = forge.util.createBuffer(traXml, "utf8");
    p7.addCertificate(cert);
    p7.addSigner({
      key,
      certificate: cert,
      digestAlgorithm: forge.pki.oids.sha256,
      authenticatedAttributes: [
        { type: forge.pki.oids.contentType, value: forge.pki.oids.data },
        { type: forge.pki.oids.messageDigest },
        // node-forge espera un Date real para signingTime, pero @types/node-forge
        // declara el tipo como string — usamos "as any" para pasar el Date correcto
        { type: forge.pki.oids.signingTime, value: new Date() as any },
      ],
    });

    p7.sign();

    const asn1 = p7.toAsn1();
    const der = forge.asn1.toDer(asn1);
    return forge.util.encode64(der.getBytes());
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    throw AppError.badRequest(
      `Error al firmar TRA: ${message}`,
      "CMS_SIGN_ERROR",
    );
  }
}
