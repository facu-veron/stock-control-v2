"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon, Monitor, Check } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useThemeConfig } from "@/providers/active-theme-provider";
import { cn } from "@/lib/utils";

const modes = [
  { value: "light", label: "Claro", icon: Sun },
  { value: "dark", label: "Oscuro", icon: Moon },
  { value: "system", label: "Sistema", icon: Monitor },
] as const;

const colorThemes = [
  { value: "default", label: "Neutro", color: "#737373" },
  { value: "blue", label: "Azul", color: "#3b82f6" },
  { value: "green", label: "Verde", color: "#10b981" },
  { value: "violet", label: "Violeta", color: "#8b5cf6" },
  { value: "rose", label: "Rosa", color: "#f43f5e" },
  { value: "orange", label: "Naranja", color: "#f97316" },
] as const;

export function AppearanceTab() {
  const { theme, setTheme } = useTheme();
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Mode selector */}
      <Card>
        <CardHeader>
          <CardTitle>Modo</CardTitle>
          <CardDescription>
            Selecciona el modo de visualizacion que prefieras
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {modes.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                className={cn(
                  "flex flex-col items-center justify-center gap-3 rounded-lg border-2 p-6 transition-colors hover:bg-accent",
                  theme === value
                    ? "border-primary bg-accent/50"
                    : "border-muted",
                )}
              >
                <Icon className="size-6" />
                <span className="text-sm font-medium">{label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Color theme selector */}
      <Card>
        <CardHeader>
          <CardTitle>Color del tema</CardTitle>
          <CardDescription>
            Selecciona el color principal de la aplicacion
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
            {colorThemes.map(({ value, label, color }) => (
              <button
                key={value}
                type="button"
                onClick={() => setActiveTheme(value)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-2 rounded-lg border-2 p-4 transition-colors hover:bg-accent",
                  activeTheme === value
                    ? "border-primary bg-accent/50"
                    : "border-muted",
                )}
              >
                <div
                  className="size-8 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-xs font-medium">{label}</span>
                {activeTheme === value && (
                  <Check className="absolute top-2 right-2 size-3.5 text-primary" />
                )}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
