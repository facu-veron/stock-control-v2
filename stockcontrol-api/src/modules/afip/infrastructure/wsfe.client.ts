import soap from "soap";
import { AppError } from "../../../shared/errors/app-error.js";
import {
  AFIP_URLS,
  type AfipEnvironment,
  type AccessTicket,
  type FECAERequest,
  type FECAEResponse,
  type AfipPuntoVenta,
  type AfipError,
} from "../domain/afip.types.js";

/**
 * Cliente WSFEv1 — Web Service de Facturación Electrónica v1 de ARCA.
 *
 * Todas las operaciones requieren un AccessTicket válido (token + sign)
 * obtenido previamente a través del WsaaClient.
 */
export class WsfeClient {
  private environment: AfipEnvironment;
  private cuit: number;

  constructor(environment: AfipEnvironment, cuit: number) {
    this.environment = environment;
    this.cuit = cuit;
  }

  /**
   * FECAESolicitar — Solicitar CAE para un comprobante.
   *
   * Es la operación principal de facturación electrónica.
   */
  async solicitarCAE(
    ticket: AccessTicket,
    request: FECAERequest,
  ): Promise<FECAEResponse> {
    const client = await this.createClient();
    const args = {
      Auth: this.buildAuth(ticket),
      FeCAEReq: request,
    };

    try {
      const [result] = await client.FECAESolicitarAsync(args);
      const response = result.FECAESolicitarResult;

      // Verificar errores globales
      this.checkErrors(response.Errors);

      return response as FECAEResponse;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en FECAESolicitar: ${msg}`,
        "WSFE_CAE_ERROR",
      );
    }
  }

  /**
   * FECompUltimoAutorizado — Obtener el último número de comprobante autorizado.
   *
   * Necesario para calcular el próximo CbteDesde/CbteHasta.
   */
  async getUltimoComprobante(
    ticket: AccessTicket,
    ptoVta: number,
    cbteTipo: number,
  ): Promise<number> {
    const client = await this.createClient();
    const args = {
      Auth: this.buildAuth(ticket),
      PtoVta: ptoVta,
      CbteTipo: cbteTipo,
    };

    try {
      const [result] = await client.FECompUltimoAutorizadoAsync(args);
      const response = result.FECompUltimoAutorizadoResult;

      this.checkErrors(response.Errors);

      return response.CbteNro ?? 0;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en FECompUltimoAutorizado: ${msg}`,
        "WSFE_LAST_VOUCHER_ERROR",
      );
    }
  }

  /**
   * FEParamGetPtosVenta — Obtener puntos de venta habilitados.
   */
  async getPuntosVenta(ticket: AccessTicket): Promise<AfipPuntoVenta[]> {
    const client = await this.createClient();
    const args = {
      Auth: this.buildAuth(ticket),
    };

    try {
      const [result] = await client.FEParamGetPtosVentaAsync(args);
      const response = result.FEParamGetPtosVentaResult;

      this.checkErrors(response.Errors);

      const ptosVenta = response.ResultGet?.PtoVenta;
      if (!ptosVenta) return [];

      // SOAP puede devolver un objeto si hay 1, o array si hay varios
      return Array.isArray(ptosVenta) ? ptosVenta : [ptosVenta];
    } catch (error) {
      if (error instanceof AppError) throw error;
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en FEParamGetPtosVenta: ${msg}`,
        "WSFE_POS_ERROR",
      );
    }
  }

  /**
   * FEParamGetTiposCbte — Obtener tipos de comprobante habilitados.
   */
  async getTiposCbte(ticket: AccessTicket): Promise<{ Id: number; Desc: string; FchDesde: string; FchHasta: string }[]> {
    const client = await this.createClient();
    const args = {
      Auth: this.buildAuth(ticket),
    };

    try {
      const [result] = await client.FEParamGetTiposCbteAsync(args);
      const response = result.FEParamGetTiposCbteResult;

      this.checkErrors(response.Errors);

      const tipos = response.ResultGet?.CbteTipo;
      if (!tipos) return [];

      return Array.isArray(tipos) ? tipos : [tipos];
    } catch (error) {
      if (error instanceof AppError) throw error;
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en FEParamGetTiposCbte: ${msg}`,
        "WSFE_CBTE_TIPOS_ERROR",
      );
    }
  }

  /**
   * FECompConsultar — Consultar un comprobante ya emitido.
   */
  async consultarComprobante(
    ticket: AccessTicket,
    ptoVta: number,
    cbteTipo: number,
    cbteNro: number,
  ) {
    const client = await this.createClient();
    const args = {
      Auth: this.buildAuth(ticket),
      FeCompConsReq: {
        CbteTipo: cbteTipo,
        CbteNro: cbteNro,
        PtoVta: ptoVta,
      },
    };

    try {
      const [result] = await client.FECompConsultarAsync(args);
      const response = result.FECompConsultarResult;

      this.checkErrors(response.Errors);

      return response.ResultGet;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en FECompConsultar: ${msg}`,
        "WSFE_CONSULTAR_ERROR",
      );
    }
  }

  // ── Helpers privados ──────────────────────────────────────────────────────

  private buildAuth(ticket: AccessTicket) {
    return {
      Token: ticket.token,
      Sign: ticket.sign,
      Cuit: this.cuit,
    };
  }

  private async createClient(): Promise<soap.Client> {
    const wsdlUrl = AFIP_URLS[this.environment].wsfe;

    try {
      return await soap.createClientAsync(wsdlUrl);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `No se pudo conectar al WSFEv1 (${this.environment}): ${msg}`,
        "WSFE_CONNECTION_ERROR",
      );
    }
  }

  private checkErrors(errors?: { Err: AfipError | AfipError[] }): void {
    if (!errors) return;

    const errList = Array.isArray(errors.Err) ? errors.Err : [errors.Err];
    if (errList.length === 0) return;

    const messages = errList.map((e) => `[${e.Code}] ${e.Msg}`).join("; ");
    throw AppError.badRequest(
      `Error AFIP: ${messages}`,
      "WSFE_AFIP_ERROR",
      { errors: errList },
    );
  }
}
