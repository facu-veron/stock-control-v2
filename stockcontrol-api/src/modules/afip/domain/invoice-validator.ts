import { CBTE_TIPO, CONDICION_IVA_RECEPTOR, DOC_TIPO } from "./afip.types.js";

/**
 * Mapeo de condición fiscal del cliente → condición IVA receptor para AFIP.
 * Regla especial: MONOTRIBUTO + Factura B → CondicionIVAReceptorId = 5 (CONSUMIDOR_FINAL)
 */
export function resolveCondicionIvaReceptor(
  taxStatus: string | null,
  cbteTipo: number,
): number {
  if (!taxStatus || taxStatus === "CONSUMIDOR_FINAL") {
    return CONDICION_IVA_RECEPTOR.CONSUMIDOR_FINAL;
  }

  // Monotributo recibiendo Factura B → se trata como Consumidor Final
  if (taxStatus === "MONOTRIBUTO" && cbteTipo === CBTE_TIPO.FACTURA_B) {
    return CONDICION_IVA_RECEPTOR.CONSUMIDOR_FINAL;
  }

  const map: Record<string, number> = {
    RESPONSABLE_INSCRIPTO: CONDICION_IVA_RECEPTOR.RESPONSABLE_INSCRIPTO,
    MONOTRIBUTO: CONDICION_IVA_RECEPTOR.MONOTRIBUTO,
    EXENTO: CONDICION_IVA_RECEPTOR.EXENTO,
  };

  return map[taxStatus] ?? CONDICION_IVA_RECEPTOR.CONSUMIDOR_FINAL;
}

/**
 * Resuelve el tipo de documento AFIP a partir del tipo interno.
 */
export function resolveDocTipo(documentType: string | null): number {
  if (!documentType) return DOC_TIPO.SIN_IDENTIFICAR;

  const map: Record<string, number> = {
    CUIT: DOC_TIPO.CUIT,
    CUIL: DOC_TIPO.CUIL,
    DNI: DOC_TIPO.DNI,
    PASAPORTE: DOC_TIPO.CI_EXTRANJERA,
  };

  return map[documentType] ?? DOC_TIPO.SIN_IDENTIFICAR;
}

/**
 * Resuelve el número de documento. Para Consumidor Final sin CUIT → 0.
 */
export function resolveDocNro(
  documentNumber: string | null | undefined,
  docTipo: number,
): number {
  if (docTipo === DOC_TIPO.SIN_IDENTIFICAR) return 0;
  if (!documentNumber) return 0;

  // Limpiar guiones, puntos, espacios
  const cleaned = documentNumber.replace(/[\s.\-]/g, "");
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

/**
 * Valida que un comprobante requiera registro en AFIP (no es Ticket).
 */
export function requiresAfipRegistration(cbteTipo: number): boolean {
  return cbteTipo !== 0; // 0 = Ticket, no se registra
}
