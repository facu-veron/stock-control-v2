export type SaleStatus = "CONFIRMED" | "CANCELLED" | "PENDING";

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  saleNumber: string | null;
  saleDate: string;
  status: SaleStatus;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  paymentMethod: string | null;
  invoiceType: string | null;
  cae: string | null;
  customer: { id: string; name: string } | null;
  items: SaleItem[];
  _count: { items: number };
  createdAt: string;
}

export interface SaleFilters {
  page?: number;
  limit?: number;
  status?: SaleStatus;
}

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  CONFIRMED: "Confirmada",
  CANCELLED: "Anulada",
  PENDING: "Pendiente",
};

// ── POS Types ───────────────────────────────────────────────────────────────

export type InvoiceType = "TICKET" | "FACTURA_A" | "FACTURA_B" | "FACTURA_C";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  stock: number;
}

export interface CreateSaleInput {
  customerId?: string;
  ptoVta: number;
  invoiceType: InvoiceType;
  items: { productId: string; quantity: number; unitPrice: number }[];
  notes?: string;
}

export const INVOICE_TYPE_LABELS: Record<InvoiceType, string> = {
  TICKET: "Ticket",
  FACTURA_A: "Factura A",
  FACTURA_B: "Factura B",
  FACTURA_C: "Factura C",
};

// Qué tipo de comprobante se puede emitir según la condición fiscal del cliente
export const VALID_INVOICE_FOR_TAX: Record<string, InvoiceType[]> = {
  RESPONSABLE_INSCRIPTO: ["FACTURA_A", "TICKET"],
  CONSUMIDOR_FINAL: ["FACTURA_B", "TICKET"],
  EXENTO: ["FACTURA_B", "TICKET"],
  MONOTRIBUTO: ["FACTURA_C", "TICKET"],
};
