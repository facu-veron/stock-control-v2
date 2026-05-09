/** Estado general de AFIP para el tenant */
export interface AfipStatus {
  mode: "HOMOLOGACION" | "PRODUCCION";
  credentialsConfigured: boolean;
  tokenStatus: "valid" | "expired" | "none";
  pointsOfSale: number;
  activePointsOfSale: number;
}

/** Credenciales AFIP (sin exponer keys) */
export interface AfipCredentialInfo {
  configured: boolean;
  service?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Punto de venta AFIP */
export interface AfipPointOfSale {
  id: string;
  tenantId: string;
  ptoVta: number;
  description: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Resultado de test de autenticación */
export interface AfipAuthResult {
  authenticated: boolean;
  generationTime: string;
  expirationTime: string;
}

/** Labels para el modo AFIP */
export const AFIP_MODE_LABELS: Record<string, string> = {
  HOMOLOGACION: "Homologación (Testing)",
  PRODUCCION: "Producción",
};

/** Labels para estado del token */
export const TOKEN_STATUS_LABELS: Record<string, string> = {
  valid: "Válido",
  expired: "Expirado",
  none: "Sin token",
};

/** Colores para el badge del token */
export const TOKEN_STATUS_VARIANT: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  valid: "default",
  expired: "destructive",
  none: "secondary",
};
