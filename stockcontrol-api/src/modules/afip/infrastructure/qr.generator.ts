import QRCode from "qrcode";

/**
 * Genera el QR de factura electrónica según la especificación de ARCA.
 *
 * Formato:
 * URL base: https://www.afip.gob.ar/fe/qr/?p=
 * Payload: JSON → Base64
 *
 * Campos del JSON:
 * - ver: versión (siempre 1)
 * - fecha: fecha del comprobante (YYYY-MM-DD)
 * - cuit: CUIT del emisor
 * - ptoVta: punto de venta
 * - tipoCmp: tipo de comprobante AFIP
 * - nroCmp: número de comprobante
 * - importe: importe total
 * - moneda: código de moneda (PES, DOL, etc.)
 * - ctz: cotización de la moneda
 * - tipoDocRec: tipo de documento del receptor
 * - nroDocRec: número de documento del receptor
 * - tipoCodAut: tipo de código de autorización (E = CAE)
 * - codAut: código de autorización (CAE)
 */

export interface QRInvoiceData {
  /** Fecha del comprobante (Date) */
  fecha: Date;
  /** CUIT del emisor (sin guiones) */
  cuit: number;
  /** Punto de venta */
  ptoVta: number;
  /** Tipo de comprobante AFIP */
  tipoCmp: number;
  /** Número de comprobante */
  nroCmp: number;
  /** Importe total */
  importe: number;
  /** Código de moneda */
  moneda: string;
  /** Cotización de la moneda */
  ctz: number;
  /** Tipo de documento del receptor */
  tipoDocRec: number;
  /** Número de documento del receptor */
  nroDocRec: number;
  /** Código de autorización electrónica (CAE) */
  codAut: string;
}

const AFIP_QR_BASE_URL = "https://www.afip.gob.ar/fe/qr/?p=";

/**
 * Genera la URL del QR ARCA para una factura electrónica.
 */
export function buildQRUrl(data: QRInvoiceData): string {
  const payload = {
    ver: 1,
    fecha: formatDate(data.fecha),
    cuit: data.cuit,
    ptoVta: data.ptoVta,
    tipoCmp: data.tipoCmp,
    nroCmp: data.nroCmp,
    importe: data.importe,
    moneda: data.moneda,
    ctz: data.ctz,
    tipoDocRec: data.tipoDocRec,
    nroDocRec: data.nroDocRec,
    tipoCodAut: "E", // E = CAE
    codAut: Number(data.codAut),
  };

  const base64 = Buffer.from(JSON.stringify(payload)).toString("base64");
  return `${AFIP_QR_BASE_URL}${base64}`;
}

/**
 * Genera una imagen QR en formato base64 (data URI) para embeder en el PDF.
 */
export async function generateQRDataUri(data: QRInvoiceData): Promise<string> {
  const url = buildQRUrl(data);
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 200,
  });
}

/**
 * Genera una imagen QR como Buffer PNG.
 */
export async function generateQRBuffer(data: QRInvoiceData): Promise<Buffer> {
  const url = buildQRUrl(data);
  return QRCode.toBuffer(url, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 200,
    type: "png",
  });
}

function formatDate(date: Date): string {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
