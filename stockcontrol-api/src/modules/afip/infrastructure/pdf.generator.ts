import puppeteer from "puppeteer";

/** Datos necesarios para generar el PDF de factura */
export interface InvoicePdfData {
  // Datos del emisor
  emisor: {
    razonSocial: string;
    cuit: string;
    condicionIva: string;
    domicilio: string;
    inicioActividades?: string;
    iibb?: string;
  };
  // Datos del comprobante
  comprobante: {
    tipo: string; // "FACTURA A", "FACTURA B", etc.
    letra: string; // "A", "B", "C"
    ptoVta: number;
    cbteNro: number;
    fecha: string;
    cae: string;
    caeVto: string;
  };
  // Datos del receptor
  receptor: {
    nombre: string;
    documento: string;
    condicionIva: string;
    domicilio?: string;
  };
  // Items
  items: {
    descripcion: string;
    cantidad: number;
    precioUnitario: number;
    ivaRate: number;
    subtotal: number;
  }[];
  // Totales
  totales: {
    subtotal: number;
    iva: number;
    total: number;
  };
  // QR
  qrDataUri: string;
  // Moneda
  moneda: {
    simbolo: string;
    codigo: string;
  };
}

/**
 * Genera un PDF de factura electrónica usando Puppeteer.
 * Retorna el PDF como Buffer.
 */
export async function generateInvoicePdf(data: InvoicePdfData): Promise<Buffer> {
  const html = buildInvoiceHtml(data);

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      margin: { top: "10mm", bottom: "10mm", left: "10mm", right: "10mm" },
      printBackground: true,
    });

    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}

function buildInvoiceHtml(data: InvoicePdfData): string {
  const { emisor, comprobante, receptor, items, totales, qrDataUri, moneda } = data;
  const fmt = (n: number) => `${moneda.simbolo} ${n.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const itemsRows = items
    .map(
      (item) => `
      <tr>
        <td>${item.descripcion}</td>
        <td class="center">${item.cantidad}</td>
        <td class="right">${fmt(item.precioUnitario)}</td>
        <td class="center">${item.ivaRate}%</td>
        <td class="right">${fmt(item.subtotal)}</td>
      </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #333; }

  .invoice { max-width: 800px; margin: 0 auto; }

  /* Header */
  .header { display: flex; border: 2px solid #333; margin-bottom: 8px; }
  .header-left, .header-right { flex: 1; padding: 12px; }
  .header-center {
    width: 60px; display: flex; align-items: flex-start; justify-content: center;
    padding-top: 8px; border-left: 2px solid #333; border-right: 2px solid #333;
  }
  .header-center .letra {
    font-size: 28px; font-weight: bold; border: 2px solid #333;
    width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;
  }
  .header-center .cod-cbte { font-size: 8px; text-align: center; margin-top: 2px; }
  .razon-social { font-size: 16px; font-weight: bold; margin-bottom: 4px; }
  .tipo-comprobante { font-size: 14px; font-weight: bold; margin-bottom: 4px; }
  .header-info { font-size: 10px; line-height: 1.5; }
  .header-right { text-align: right; }
  .cbte-num { font-size: 14px; font-weight: bold; }

  /* Receptor */
  .receptor { border: 1px solid #ccc; padding: 10px; margin-bottom: 8px; }
  .receptor-grid { display: flex; gap: 20px; flex-wrap: wrap; }
  .receptor-field { flex: 1; min-width: 200px; }
  .receptor-label { font-weight: bold; font-size: 10px; color: #666; }

  /* Items */
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  th { background: #f0f0f0; padding: 6px 8px; border: 1px solid #ccc; font-size: 10px; text-transform: uppercase; }
  td { padding: 5px 8px; border: 1px solid #eee; }
  .center { text-align: center; }
  .right { text-align: right; }

  /* Totales */
  .footer { display: flex; gap: 16px; }
  .qr-section { flex: 0 0 220px; text-align: center; }
  .qr-section img { width: 160px; height: 160px; }
  .qr-label { font-size: 9px; color: #666; margin-top: 4px; }
  .totals { flex: 1; }
  .total-row { display: flex; justify-content: space-between; padding: 4px 8px; border-bottom: 1px solid #eee; }
  .total-row.grand { font-size: 14px; font-weight: bold; border-top: 2px solid #333; border-bottom: none; padding-top: 8px; }

  /* CAE */
  .cae-section { margin-top: 12px; padding: 8px; border: 1px solid #ccc; font-size: 10px; display: flex; justify-content: space-between; }
  .cae-label { font-weight: bold; }
</style>
</head>
<body>
<div class="invoice">

  <!-- Header -->
  <div class="header">
    <div class="header-left">
      <div class="razon-social">${escapeHtml(emisor.razonSocial)}</div>
      <div class="header-info">
        <div>CUIT: ${emisor.cuit}</div>
        <div>Condición IVA: ${emisor.condicionIva}</div>
        <div>Domicilio: ${escapeHtml(emisor.domicilio)}</div>
        ${emisor.inicioActividades ? `<div>Inicio Actividades: ${emisor.inicioActividades}</div>` : ""}
        ${emisor.iibb ? `<div>IIBB: ${emisor.iibb}</div>` : ""}
      </div>
    </div>
    <div class="header-center">
      <div>
        <div class="letra">${comprobante.letra}</div>
        <div class="cod-cbte">COD. ${getCodComprobante(comprobante.tipo)}</div>
      </div>
    </div>
    <div class="header-right">
      <div class="tipo-comprobante">${comprobante.tipo}</div>
      <div class="cbte-num">Nro: ${String(comprobante.ptoVta).padStart(5, "0")}-${String(comprobante.cbteNro).padStart(8, "0")}</div>
      <div class="header-info">
        <div>Fecha: ${comprobante.fecha}</div>
      </div>
    </div>
  </div>

  <!-- Receptor -->
  <div class="receptor">
    <div class="receptor-grid">
      <div class="receptor-field">
        <div class="receptor-label">CLIENTE</div>
        <div>${escapeHtml(receptor.nombre)}</div>
      </div>
      <div class="receptor-field">
        <div class="receptor-label">DOCUMENTO</div>
        <div>${receptor.documento}</div>
      </div>
      <div class="receptor-field">
        <div class="receptor-label">CONDICIÓN IVA</div>
        <div>${receptor.condicionIva}</div>
      </div>
      ${receptor.domicilio ? `<div class="receptor-field"><div class="receptor-label">DOMICILIO</div><div>${escapeHtml(receptor.domicilio)}</div></div>` : ""}
    </div>
  </div>

  <!-- Items -->
  <table>
    <thead>
      <tr>
        <th style="text-align:left">Descripción</th>
        <th>Cant.</th>
        <th>P. Unit.</th>
        <th>IVA</th>
        <th>Subtotal</th>
      </tr>
    </thead>
    <tbody>
      ${itemsRows}
    </tbody>
  </table>

  <!-- Footer: QR + Totales -->
  <div class="footer">
    <div class="qr-section">
      <img src="${qrDataUri}" alt="QR Factura" />
      <div class="qr-label">Comprobante verificable en afip.gob.ar</div>
    </div>
    <div class="totals">
      <div class="total-row">
        <span>Subtotal (neto gravado)</span>
        <span>${fmt(totales.subtotal)}</span>
      </div>
      <div class="total-row">
        <span>IVA</span>
        <span>${fmt(totales.iva)}</span>
      </div>
      <div class="total-row grand">
        <span>TOTAL</span>
        <span>${fmt(totales.total)}</span>
      </div>
    </div>
  </div>

  <!-- CAE -->
  <div class="cae-section">
    <div>
      <span class="cae-label">CAE:</span> ${comprobante.cae}
    </div>
    <div>
      <span class="cae-label">Vto. CAE:</span> ${comprobante.caeVto}
    </div>
  </div>

</div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getCodComprobante(tipo: string): string {
  if (tipo.includes("A")) return "01";
  if (tipo.includes("B")) return "06";
  if (tipo.includes("C")) return "11";
  return "00";
}
