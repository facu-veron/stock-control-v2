// ─────────────────────────────────────────────────────────────────────────────
// Tipos del dominio AFIP / ARCA
// ─────────────────────────────────────────────────────────────────────────────

/** URLs de los servicios ARCA según entorno */
export const AFIP_URLS = {
  HOMOLOGACION: {
    wsaa: "https://wsaahomo.afip.gov.ar/ws/services/LoginCms?WSDL",
    wsfe: "https://wswhomo.afip.gov.ar/wsfev1/service.asmx?WSDL",
  },
  PRODUCCION: {
    wsaa: "https://wsaa.afip.gov.ar/ws/services/LoginCms?WSDL",
    wsfe: "https://servicios1.afip.gov.ar/wsfev1/service.asmx?WSDL",
  },
} as const;

export type AfipEnvironment = keyof typeof AFIP_URLS;

/** Servicio ARCA al que se solicita acceso (TRA) */
export const AFIP_SERVICE = "wsfe" as const;

// ─────────────────────────────────────────────────────────────────────────────
// WSAA — Web Service de Autenticación y Autorización
// ─────────────────────────────────────────────────────────────────────────────

/** Ticket de acceso devuelto por WSAA */
export interface AccessTicket {
  token: string;
  sign: string;
  generationTime: Date;
  expirationTime: Date;
  rawXml?: string;
}

/** Credenciales necesarias para firmar el TRA */
export interface AfipCertificateData {
  certPem: string;
  keyPem: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// WSFEv1 — Web Service de Facturación Electrónica
// ─────────────────────────────────────────────────────────────────────────────

/** Tipos de comprobante AFIP */
export const CBTE_TIPO = {
  FACTURA_A: 1,
  NOTA_DEBITO_A: 2,
  NOTA_CREDITO_A: 3,
  FACTURA_B: 6,
  NOTA_DEBITO_B: 7,
  NOTA_CREDITO_B: 8,
  FACTURA_C: 11,
  NOTA_DEBITO_C: 12,
  NOTA_CREDITO_C: 13,
} as const;

/** Tipos de documento AFIP */
export const DOC_TIPO = {
  CUIT: 80,
  CUIL: 86,
  CDI: 87,
  DNI: 96,
  SIN_IDENTIFICAR: 99,
  CI_EXTRANJERA: 91,
} as const;

/** Códigos de IVA AFIP */
export const IVA_ID = {
  NO_GRAVADO: 1,
  EXENTO: 2,
  CERO: 3,
  IVA_10_5: 4,
  IVA_21: 5,
  IVA_27: 6,
  IVA_5: 8,
  IVA_2_5: 9,
} as const;

/** Mapeo alícuota % → código AFIP */
export function ivaRateToAfipId(rate: number): number {
  const map: Record<number, number> = {
    0: IVA_ID.CERO,
    2.5: IVA_ID.IVA_2_5,
    5: IVA_ID.IVA_5,
    10.5: IVA_ID.IVA_10_5,
    21: IVA_ID.IVA_21,
    27: IVA_ID.IVA_27,
  };
  return map[rate] ?? IVA_ID.IVA_21;
}

/** Condición frente al IVA del receptor */
export const CONDICION_IVA_RECEPTOR = {
  RESPONSABLE_INSCRIPTO: 1,
  EXENTO: 4,
  CONSUMIDOR_FINAL: 5,
  MONOTRIBUTO: 6,
  NO_CATEGORIZADO: 7,
} as const;

/** Monedas */
export const MONEDA = {
  PESOS: { id: "PES", cotiz: 1 },
  DOLAR: { id: "DOL", cotiz: 0 }, // cotización dinámica
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// Request / Response del WSFEv1
// ─────────────────────────────────────────────────────────────────────────────

export interface FECAERequest {
  FeCabReq: {
    CantReg: number;
    PtoVta: number;
    CbteTipo: number;
  };
  FeDetReq: {
    FECAEDetRequest: FECAEDetRequest[];
  };
}

export interface FECAEDetRequest {
  Concepto: number; // 1=Productos, 2=Servicios, 3=Ambos
  DocTipo: number;
  DocNro: number;
  CbteDesde: number;
  CbteHasta: number;
  CbteFch: string; // YYYYMMDD
  ImpTotal: number;
  ImpTotConc: number; // no gravado
  ImpNeto: number;
  ImpOpEx: number; // exento
  ImpIVA: number;
  ImpTrib: number;
  MonId: string;
  MonCotiz: number;
  Iva?: { AlicIva: AlicIva[] };
  // Servicios (Concepto 2 o 3)
  FchServDesde?: string;
  FchServHasta?: string;
  FchVtoPago?: string;
}

export interface AlicIva {
  Id: number;
  BaseImp: number;
  Importe: number;
}

export interface FECAEResponse {
  FeCabResp: {
    Cuit: number;
    PtoVta: number;
    CbteTipo: number;
    FchProceso: string;
    CantReg: number;
    Resultado: "A" | "R" | "P"; // Aprobado, Rechazado, Parcial
  };
  FeDetResp: {
    FECAEDetResponse: FECAEDetResponse[];
  };
  Errors?: { Err: AfipError[] };
}

export interface FECAEDetResponse {
  Concepto: number;
  DocTipo: number;
  DocNro: number;
  CbteDesde: number;
  CbteHasta: number;
  CbteFch: string;
  Resultado: "A" | "R";
  CAE: string;
  CAEFchVto: string; // YYYYMMDD
  Observaciones?: { Obs: AfipObservacion[] };
}

export interface AfipError {
  Code: number;
  Msg: string;
}

export interface AfipObservacion {
  Code: number;
  Msg: string;
}

/** Punto de venta devuelto por FEParamGetPtosVenta */
export interface AfipPuntoVenta {
  Nro: number;
  EmisionTipo: string;
  Bloqueado: string;
  FchBaja: string;
}
