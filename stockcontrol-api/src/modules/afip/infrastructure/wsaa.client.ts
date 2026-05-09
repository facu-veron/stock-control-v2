import soap from "soap";
import { AppError } from "../../../shared/errors/app-error.js";
import {
  AFIP_URLS,
  AFIP_SERVICE,
  type AfipEnvironment,
  type AccessTicket,
  type AfipCertificateData,
} from "../domain/afip.types.js";
import { buildTRA, signTRA } from "./certificate.helper.js";

/**
 * Cliente WSAA — Web Service de Autenticación y Autorización de ARCA.
 *
 * Obtiene un AccessTicket (token + sign) firmando un TRA con el certificado
 * del contribuyente y enviándolo al endpoint LoginCms.
 */
export class WsaaClient {
  private environment: AfipEnvironment;

  constructor(environment: AfipEnvironment) {
    this.environment = environment;
  }

  /**
   * Solicita un nuevo AccessTicket al WSAA.
   *
   * Flujo:
   * 1. Genera el TRA (XML con uniqueId, ventana de tiempo, servicio)
   * 2. Firma el TRA con CMS (PKCS#7) usando cert + key del contribuyente
   * 3. Envía el CMS base64 al endpoint LoginCms via SOAP
   * 4. Parsea la respuesta XML para extraer token, sign y tiempos
   */
  async authenticate(credentials: AfipCertificateData): Promise<AccessTicket> {
    const wsdlUrl = AFIP_URLS[this.environment].wsaa;

    // 1. Generar TRA
    const traXml = buildTRA(AFIP_SERVICE);

    // 2. Firmar con CMS
    const cms = signTRA(traXml, credentials.certPem, credentials.keyPem);

    // 3. Llamar al servicio SOAP
    let client: soap.Client;
    try {
      client = await soap.createClientAsync(wsdlUrl, {
        // OpenSSL: AFIP usa DH keys de 1024 bits (deprecated en OpenSSL 3)
        // El SECLEVEL=1 se configura en openssl.cnf a nivel de proceso
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `No se pudo conectar al WSAA (${this.environment}): ${msg}`,
        "WSAA_CONNECTION_ERROR",
      );
    }

    let result: LoginCmsResult;
    try {
      [result] = await client.loginCmsAsync({ in0: cms });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Error desconocido";
      throw AppError.badRequest(
        `Error en LoginCms: ${msg}`,
        "WSAA_LOGIN_ERROR",
      );
    }

    // 4. Parsear respuesta
    const responseXml = result.loginCmsReturn;
    return this.parseLoginResponse(responseXml);
  }

  /**
   * Parsea el XML de respuesta del WSAA.
   *
   * Formato esperado:
   * ```xml
   * <loginTicketResponse version="1.0">
   *   <header>
   *     <source>...</source>
   *     <destination>...</destination>
   *     <uniqueId>...</uniqueId>
   *     <generationTime>...</generationTime>
   *     <expirationTime>...</expirationTime>
   *   </header>
   *   <credentials>
   *     <token>...</token>
   *     <sign>...</sign>
   *   </credentials>
   * </loginTicketResponse>
   * ```
   */
  private parseLoginResponse(xml: string): AccessTicket {
    const token = this.extractXmlValue(xml, "token");
    const sign = this.extractXmlValue(xml, "sign");
    const generationTimeStr = this.extractXmlValue(xml, "generationTime");
    const expirationTimeStr = this.extractXmlValue(xml, "expirationTime");

    if (!token || !sign) {
      throw AppError.badRequest(
        "Respuesta WSAA inválida: faltan token o sign",
        "WSAA_INVALID_RESPONSE",
      );
    }

    return {
      token,
      sign,
      generationTime: new Date(generationTimeStr),
      expirationTime: new Date(expirationTimeStr),
      rawXml: xml,
    };
  }

  /**
   * Extrae un valor de un tag XML simple (sin atributos, sin nesting profundo).
   */
  private extractXmlValue(xml: string, tagName: string): string {
    const regex = new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`);
    const match = xml.match(regex);
    return match?.[1]?.trim() ?? "";
  }
}

/** Tipo de respuesta del SOAP LoginCms */
interface LoginCmsResult {
  loginCmsReturn: string;
}
