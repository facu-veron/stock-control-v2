"use client";

import { useCallback, useEffect, useState } from "react";
import { afipService } from "../services/afip.service";
import type {
  AfipStatus,
  AfipCredentialInfo,
  AfipPointOfSale,
} from "../types/afip.types";
import { toast } from "sonner";

export function useAfip() {
  const [status, setStatus] = useState<AfipStatus | null>(null);
  const [credentials, setCredentials] = useState<AfipCredentialInfo | null>(null);
  const [pointsOfSale, setPointsOfSale] = useState<AfipPointOfSale[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const [statusRes, credRes, posRes] = await Promise.all([
        afipService.getStatus(),
        afipService.getCredentials(),
        afipService.getPointsOfSale(),
      ]);
      setStatus(statusRes.data);
      setCredentials(credRes.data);
      setPointsOfSale(posRes.data);
    } catch {
      toast.error("Error al cargar configuración AFIP");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  async function uploadCredentials(certPem: string, keyPem: string) {
    setIsUploading(true);
    try {
      await afipService.uploadCredentials(certPem, keyPem);
      toast.success("Credenciales guardadas correctamente");
      await fetchAll();
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error al guardar credenciales";
      toast.error(msg);
      throw error;
    } finally {
      setIsUploading(false);
    }
  }

  async function deleteCredentials() {
    try {
      await afipService.deleteCredentials();
      toast.success("Credenciales eliminadas");
      await fetchAll();
    } catch {
      toast.error("Error al eliminar credenciales");
    }
  }

  async function testAuth() {
    setIsTesting(true);
    try {
      const res = await afipService.testAuth();
      toast.success(
        `Autenticación exitosa — Token válido hasta ${new Date(res.data.expirationTime).toLocaleString("es-AR")}`,
      );
      await fetchAll();
      return res.data;
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error de autenticación";
      toast.error(msg);
      throw error;
    } finally {
      setIsTesting(false);
    }
  }

  async function syncPointsOfSale() {
    setIsSyncing(true);
    try {
      const res = await afipService.syncPointsOfSale();
      setPointsOfSale(res.data);
      toast.success(`${res.data.length} puntos de venta sincronizados`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error al sincronizar";
      toast.error(msg);
    } finally {
      setIsSyncing(false);
    }
  }

  return {
    status,
    credentials,
    pointsOfSale,
    isLoading,
    isUploading,
    isTesting,
    isSyncing,
    uploadCredentials,
    deleteCredentials,
    testAuth,
    syncPointsOfSale,
    refresh: fetchAll,
  };
}
