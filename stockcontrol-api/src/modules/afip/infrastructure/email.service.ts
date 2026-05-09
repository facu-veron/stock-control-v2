import { Resend } from "resend";
import { env } from "../../../config/env.js";

/** Datos para enviar una factura por email */
export interface InvoiceEmailData {
  to: string;
  customerName: string;
  emisorName: string;
  comprobanteDesc: string; // ej: "Factura B 00001-00000012"
  total: string; // formateado
  pdfBuffer: Buffer;
  pdfFilename: string; // ej: "factura-b-00001-00000012.pdf"
}

/**
 * Envía la factura electrónica por email al cliente usando Resend.
 *
 * Si no hay API key de Resend configurada, loguea y retorna sin error
 * (no bloquear la venta por falta de email).
 */
export async function sendInvoiceEmail(data: InvoiceEmailData): Promise<{ sent: boolean; id?: string }> {
  if (!env.RESEND_API_KEY) {
    console.warn("[email] RESEND_API_KEY no configurada — email no enviado");
    return { sent: false };
  }

  const resend = new Resend(env.RESEND_API_KEY);

  try {
    const result = await resend.emails.send({
      from: `${data.emisorName} <${env.EMAIL_FROM}>`,
      to: data.to,
      subject: `${data.comprobanteDesc} — ${data.emisorName}`,
      html: buildEmailHtml(data),
      attachments: [
        {
          filename: data.pdfFilename,
          content: data.pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    return { sent: true, id: result.data?.id };
  } catch (error) {
    // No lanzar error — el email es secondary, la factura ya se emitió
    console.error("[email] Error al enviar factura:", error);
    return { sent: false };
  }
}

function buildEmailHtml(data: InvoiceEmailData): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #333;">Comprobante electrónico</h2>
      <p>Hola ${escapeHtml(data.customerName)},</p>
      <p>
        Adjuntamos tu comprobante <strong>${escapeHtml(data.comprobanteDesc)}</strong>
        por un total de <strong>${data.total}</strong>.
      </p>
      <p style="color: #666; font-size: 14px;">
        Este comprobante fue autorizado por AFIP/ARCA y tiene validez fiscal.
      </p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
      <p style="color: #999; font-size: 12px;">
        ${escapeHtml(data.emisorName)}
      </p>
    </div>
  `;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
