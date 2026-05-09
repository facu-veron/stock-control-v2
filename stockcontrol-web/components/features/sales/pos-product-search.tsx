"use client";

import { useState, useEffect } from "react";
import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { productsService } from "@/features/products/services/products.service";
import type { Product } from "@/features/products/types/products.types";

interface Props {
  onAdd: (product: { id: string; name: string; price: number; stock: number }) => void;
}

export function PosProductSearch({ onAdd }: Props) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (search.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await productsService.getAll({ search, limit: 10, active: true });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  function formatPrice(value: number) {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0 }).format(value);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Buscar producto por nombre o SKU..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />
      </div>

      {isSearching && (
        <p className="text-sm text-muted-foreground px-1">Buscando...</p>
      )}

      {results.length > 0 && (
        <div className="border rounded-lg divide-y max-h-64 overflow-y-auto">
          {results.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-3 py-2 hover:bg-muted/50"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{p.name}</p>
                <div className="flex gap-2 text-xs text-muted-foreground">
                  <span>{p.sku || "Sin SKU"}</span>
                  <span>·</span>
                  <span className="tabular-nums">{formatPrice(p.price)}</span>
                  <span>·</span>
                  <Badge
                    variant={p.stock > 0 ? "secondary" : "destructive"}
                    className="text-xs px-1 py-0"
                  >
                    Stock: {p.stock}
                  </Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                disabled={p.stock <= 0}
                onClick={() => {
                  onAdd({ id: p.id, name: p.name, price: p.price, stock: p.stock });
                }}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {search.length >= 2 && !isSearching && results.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">
          No se encontraron productos
        </p>
      )}
    </div>
  );
}
