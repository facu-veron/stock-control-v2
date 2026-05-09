"use client";

import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { customersService } from "@/features/customers/services/customers.service";
import type { Customer } from "@/features/customers/types/customers.types";
import {
  INVOICE_TYPE_LABELS,
  VALID_INVOICE_FOR_TAX,
  type InvoiceType,
  type CartItem,
} from "@/features/sales/types/sales.types";

function formatPrice(value: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0 }).format(value);
}

interface Props {
  items: CartItem[];
  subtotal: number;
  ivaAmount: number;
  total: number;
  itemCount: number;
  onConfirm: (data: { customerId?: string; invoiceType: InvoiceType; notes?: string }) => Promise<void>;
}

export function PosCheckout({ items, subtotal, ivaAmount, total, itemCount, onConfirm }: Props) {
  // Customer search
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerResults, setCustomerResults] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);

  // Invoice type
  const [invoiceType, setInvoiceType] = useState<InvoiceType>("TICKET");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Available invoice types based on selected customer
  const availableInvoiceTypes: InvoiceType[] = selectedCustomer
    ? VALID_INVOICE_FOR_TAX[selectedCustomer.taxStatus] ?? ["TICKET"]
    : ["TICKET"];

  // Reset invoice type when customer changes
  useEffect(() => {
    if (!availableInvoiceTypes.includes(invoiceType)) {
      setInvoiceType(availableInvoiceTypes[0]);
    }
  }, [selectedCustomer, availableInvoiceTypes, invoiceType]);

  // Customer search with debounce
  useEffect(() => {
    if (customerSearch.length < 2) {
      setCustomerResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearchingCustomer(true);
      try {
        const res = await customersService.getAll({ search: customerSearch, limit: 5 });
        setCustomerResults(res.data);
      } catch {
        setCustomerResults([]);
      } finally {
        setIsSearchingCustomer(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [customerSearch]);

  async function handleConfirm() {
    if (items.length === 0) return;
    setIsSubmitting(true);
    try {
      await onConfirm({
        customerId: selectedCustomer?.id,
        invoiceType,
        notes: notes || undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Customer selection */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Cliente</label>
        {selectedCustomer ? (
          <div className="flex items-center justify-between border rounded-md px-3 py-2">
            <div>
              <p className="text-sm font-medium">{selectedCustomer.name}</p>
              <p className="text-xs text-muted-foreground">
                {selectedCustomer.documentType} {selectedCustomer.documentNumber} · {selectedCustomer.taxStatus.replace(/_/g, " ")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedCustomer(null);
                setCustomerSearch("");
                setInvoiceType("TICKET");
              }}
            >
              Cambiar
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Buscar cliente (o dejar vacío para Cons. Final)..."
                className="pl-9"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
              />
            </div>
            {isSearchingCustomer && <p className="text-xs text-muted-foreground">Buscando...</p>}
            {customerResults.length > 0 && (
              <div className="border rounded-lg divide-y max-h-40 overflow-y-auto">
                {customerResults.map((c) => (
                  <button
                    key={c.id}
                    className="w-full text-left px-3 py-2 hover:bg-muted/50 text-sm"
                    onClick={() => {
                      setSelectedCustomer(c);
                      setCustomerSearch("");
                      setCustomerResults([]);
                    }}
                  >
                    <p className="font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.documentType} {c.documentNumber}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invoice type */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Tipo de comprobante</label>
        <select
          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
          value={invoiceType}
          onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
        >
          {availableInvoiceTypes.map((type) => (
            <option key={type} value={type}>
              {INVOICE_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </div>

      {/* Notes */}
      <div>
        <label className="text-sm font-medium mb-1.5 block">Notas (opcional)</label>
        <Input
          placeholder="Observaciones..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      <Separator />

      {/* Totals */}
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between text-muted-foreground">
          <span>Subtotal ({itemCount} items)</span>
          <span className="tabular-nums">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>IVA (21%)</span>
          <span className="tabular-nums">{formatPrice(ivaAmount)}</span>
        </div>
        <Separator />
        <div className="flex justify-between font-semibold text-lg">
          <span>Total</span>
          <span className="tabular-nums">{formatPrice(total)}</span>
        </div>
      </div>

      <Button
        className="w-full h-12 text-base"
        disabled={items.length === 0 || isSubmitting}
        onClick={handleConfirm}
      >
        {isSubmitting ? <Spinner className="mr-2" /> : null}
        Confirmar venta
      </Button>
    </div>
  );
}
