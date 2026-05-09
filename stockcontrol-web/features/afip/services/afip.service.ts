import { http } from "@/shared/api/http-client";
import type {
  AfipStatus,
  AfipCredentialInfo,
  AfipPointOfSale,
  AfipAuthResult,
} from "../types/afip.types";

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const afipService = {
  /** Estado general AFIP */
  getStatus() {
    return http.get<ApiResponse<AfipStatus>>("/afip/status");
  },

  /** Ver si hay credenciales */
  getCredentials() {
    return http.get<ApiResponse<AfipCredentialInfo>>("/afip/credentials");
  },

  /** Subir certificado y clave PEM */
  uploadCredentials(certPem: string, keyPem: string) {
    return http.post<ApiResponse<null>>("/afip/credentials", { certPem, keyPem });
  },

  /** Eliminar credenciales */
  deleteCredentials() {
    return http.delete<ApiResponse<null>>("/afip/credentials");
  },

  /** Probar autenticación contra WSAA */
  testAuth() {
    return http.post<ApiResponse<AfipAuthResult>>("/afip/test-auth", {});
  },

  /** Listar puntos de venta */
  getPointsOfSale() {
    return http.get<ApiResponse<AfipPointOfSale[]>>("/afip/points-of-sale");
  },

  /** Sincronizar puntos de venta desde ARCA */
  syncPointsOfSale() {
    return http.post<ApiResponse<AfipPointOfSale[]>>("/afip/sync-points-of-sale", {});
  },
};
