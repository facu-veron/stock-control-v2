// Tipos de comprobante según AFIP
export const INVOICE_TYPE = {
  FACTURA_A: 1,
  FACTURA_B: 6,
  FACTURA_C: 11,
  TICKET: 0, // No se registra en AFIP
} as const;

export type InvoiceTypeUI = keyof typeof INVOICE_TYPE;

// Condición fiscal del cliente (UI → schema TaxStatus)
export type TaxStatusUI =
  | "RESPONSABLE_INSCRIPTO"
  | "MONOTRIBUTO"
  | "EXENTO"
  | "CONSUMIDOR_FINAL";

// Combinaciones válidas comprobante → condición fiscal
const VALID_COMBINATIONS: Record<InvoiceTypeUI, TaxStatusUI[]> = {
  FACTURA_A: ["RESPONSABLE_INSCRIPTO"],
  FACTURA_B: ["CONSUMIDOR_FINAL", "EXENTO"],
  FACTURA_C: ["MONOTRIBUTO"],
  TICKET: ["RESPONSABLE_INSCRIPTO", "MONOTRIBUTO", "EXENTO", "CONSUMIDOR_FINAL"],
};

export function validateInvoiceType(
  invoiceType: InvoiceTypeUI,
  taxStatus: TaxStatusUI | null | undefined,
): void {
  if (invoiceType === "TICKET") return; // Ticket no requiere validación

  if (!taxStatus) {
    throw new Error("Se requiere condición fiscal del cliente para este tipo de comprobante");
  }

  const valid = VALID_COMBINATIONS[invoiceType];
  if (!valid.includes(taxStatus)) {
    throw new Error(
      `${invoiceType} no es válido para un cliente ${taxStatus}. ` +
      `Tipos válidos: ${VALID_COMBINATIONS[invoiceType].join(", ")}`,
    );
  }
}

export function getIvaRate(ivaRate: number): number {
  const valid = [0, 10.5, 21, 27];
  return valid.includes(ivaRate) ? ivaRate : 21;
}
