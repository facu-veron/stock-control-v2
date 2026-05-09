"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PosProductSearch } from "@/components/features/sales/pos-product-search";
import { PosCart } from "@/components/features/sales/pos-cart";
import { PosCheckout } from "@/components/features/sales/pos-checkout";
import { useCart } from "@/features/sales/hooks/use-cart";
import { salesService } from "@/features/sales/services/sales.service";
import type { InvoiceType } from "@/features/sales/types/sales.types";
import { ApiError } from "@/shared/api/http-client";

export default function NewSalePage() {
  const router = useRouter();
  const cart = useCart();

  async function handleConfirm(data: { customerId?: string; invoiceType: InvoiceType; notes?: string }) {
    try {
      await salesService.create({
        customerId: data.customerId,
        ptoVta: 1,
        invoiceType: data.invoiceType,
        items: cart.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.price,
        })),
        notes: data.notes,
      });
      toast.success("Venta registrada correctamente");
      cart.clear();
      router.push("/dashboard/sales");
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
      } else {
        toast.error("Error al registrar la venta");
      }
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4 lg:p-6 h-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Nueva venta</h1>
        <p className="text-sm text-muted-foreground">
          Buscá productos, armá el carrito y confirmá la venta
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* Left: Product search + cart */}
        <div className="lg:col-span-2 flex flex-col gap-4 border rounded-lg p-4">
          <PosProductSearch onAdd={cart.addItem} />
          <div className="border-t pt-4 flex-1 flex flex-col min-h-0">
            <h2 className="text-sm font-medium text-muted-foreground mb-2">
              Carrito ({cart.itemCount} items)
            </h2>
            <PosCart
              items={cart.items}
              onUpdateQuantity={cart.updateQuantity}
              onRemove={cart.removeItem}
            />
          </div>
        </div>

        {/* Right: Checkout panel */}
        <div className="border rounded-lg p-4">
          <h2 className="text-sm font-medium text-muted-foreground mb-4">Resumen</h2>
          <PosCheckout
            items={cart.items}
            subtotal={cart.subtotal}
            ivaAmount={cart.ivaAmount}
            total={cart.total}
            itemCount={cart.itemCount}
            onConfirm={handleConfirm}
          />
        </div>
      </div>
    </div>
  );
}
