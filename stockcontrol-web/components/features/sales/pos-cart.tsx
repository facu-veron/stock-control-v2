"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CartItem } from "@/features/sales/types/sales.types";

function formatPrice(value: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0 }).format(value);
}

interface Props {
  items: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export function PosCart({ items, onUpdateQuantity, onRemove }: Props) {
  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm py-12">
        Agregá productos para comenzar
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto divide-y">
      {items.map((item) => (
        <div key={item.productId} className="flex items-center gap-3 px-1 py-3">
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{item.name}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatPrice(item.price)} c/u
            </p>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
            >
              <Minus className="size-3" />
            </Button>
            <span className="w-8 text-center text-sm tabular-nums font-medium">
              {item.quantity}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={item.quantity >= item.stock}
              onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
            >
              <Plus className="size-3" />
            </Button>
          </div>

          <span className="w-24 text-right text-sm font-medium tabular-nums">
            {formatPrice(item.price * item.quantity)}
          </span>

          <Button
            variant="ghost"
            size="icon"
            className="size-7 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(item.productId)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ))}
    </div>
  );
}
