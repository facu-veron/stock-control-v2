"use client";

import { useCallback, useEffect, useState } from "react";
import { settingsService } from "../services/settings.service";
import type { TenantSettings, SettingsFormData } from "../types/settings.types";
import { toast } from "sonner";

export function useSettings() {
  const [settings, setSettings] = useState<TenantSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await settingsService.get();
      setSettings(res.data);
    } catch {
      toast.error("Error al cargar configuración");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch();
  }, [fetch]);

  async function update(data: SettingsFormData) {
    const res = await settingsService.update(data);
    setSettings(res.data);
    toast.success("Configuración guardada");
    return res.data;
  }

  return { settings, isLoading, update };
}
