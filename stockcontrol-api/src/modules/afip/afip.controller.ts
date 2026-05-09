import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../shared/types/index.js";
import { AppError } from "../../shared/errors/app-error.js";
import { afipRepository } from "./afip.repository.js";
import { authenticateAfip } from "./use-cases/authenticate.use-case.js";
import { issueInvoice } from "./use-cases/issue-invoice.use-case.js";
import { syncPointsOfSale } from "./use-cases/sync-points-of-sale.use-case.js";
import { processInvoice } from "./use-cases/process-invoice.use-case.js";
import { normalizePem, buildTRA, signTRA } from "./infrastructure/certificate.helper.js";
import { AFIP_URLS, AFIP_SERVICE } from "./domain/afip.types.js";

export const afipController = {
  /**
   * GET /api/afip/credentials
   * Devuelve si el tenant tiene credenciales AFIP configuradas (sin exponer keys).
   */
  async getCredentials(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const credentials = await afipRepository.findCredentials(req.user.tenantId);

      if (!credentials) {
        return res.json({
          success: true,
          data: { configured: false },
        });
      }

      res.json({
        success: true,
        data: {
          configured: true,
          service: credentials.service,
          createdAt: credentials.createdAt,
          updatedAt: credentials.updatedAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/credentials
   * Sube certificado y clave privada PEM para el tenant.
   *
   * Body: { certPem: string, keyPem: string }
   */
  async uploadCredentials(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { certPem, keyPem } = req.body;

      if (!certPem || !keyPem) {
        throw AppError.badRequest(
          "Se requieren certPem y keyPem",
          "MISSING_CREDENTIALS",
        );
      }

      // Validar formato PEM
      try {
        normalizePem(certPem);
        normalizePem(keyPem);
      } catch {
        throw AppError.badRequest(
          "Formato de certificado o clave privada inválido. Asegúrese de enviar archivos PEM válidos.",
          "INVALID_PEM_FORMAT",
        );
      }

      await afipRepository.upsertCredentials(req.user.tenantId, {
        certPem,
        keyPem,
      });

      res.json({
        success: true,
        message: "Credenciales AFIP guardadas correctamente",
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/afip/credentials
   * Elimina las credenciales AFIP del tenant.
   */
  async deleteCredentials(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      await afipRepository.deleteCredentials(req.user.tenantId);
      res.json({
        success: true,
        message: "Credenciales AFIP eliminadas",
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/test-auth
   * Prueba la autenticación contra el WSAA para verificar que las credenciales funcionan.
   */
  async testAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const ticket = await authenticateAfip(req.user.tenantId);

      res.json({
        success: true,
        data: {
          authenticated: true,
          generationTime: ticket.generationTime,
          expirationTime: ticket.expirationTime,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/debug-cms
   * Genera el TRA y CMS sin enviarlo a WSAA — para diagnóstico.
   * Devuelve el TRA XML, el CMS base64, y la URL del WSDL.
   */
  async debugCms(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const credentials = await afipRepository.findCredentials(req.user.tenantId);
      if (!credentials) {
        throw AppError.badRequest("No hay credenciales AFIP configuradas", "AFIP_NO_CREDENTIALS");
      }

      const mode = await afipRepository.getTenantAfipMode(req.user.tenantId);

      // Generar TRA
      const traXml = buildTRA(AFIP_SERVICE);

      // Firmar con CMS
      const cms = signTRA(traXml, credentials.certPem, credentials.keyPem);

      // Info del certificado
      let certInfo = "No se pudo parsear";
      try {
        const forge = (await import("node-forge")).default;
        const cert = forge.pki.certificateFromPem(normalizePem(credentials.certPem));
        certInfo = JSON.stringify({
          subject: cert.subject.attributes.map(a => `${a.shortName}=${a.value}`).join(", "),
          issuer: cert.issuer.attributes.map(a => `${a.shortName}=${a.value}`).join(", "),
          serialNumber: cert.serialNumber,
          validFrom: cert.validity.notBefore.toISOString(),
          validTo: cert.validity.notAfter.toISOString(),
        }, null, 2);
      } catch (e) {
        certInfo = `Error: ${e instanceof Error ? e.message : "unknown"}`;
      }

      res.json({
        success: true,
        data: {
          environment: mode,
          wsaaUrl: AFIP_URLS[mode as keyof typeof AFIP_URLS]?.wsaa ?? "unknown",
          traXml,
          cmsBase64: cms,
          cmsLength: cms.length,
          certInfo,
          soapPayload: {
            description: "Enviar este JSON como body al endpoint loginCms del WSDL",
            in0: cms,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/afip/points-of-sale
   * Devuelve los puntos de venta del tenant.
   */
  async getPointsOfSale(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const points = await afipRepository.findPointsOfSale(req.user.tenantId);
      res.json({ success: true, data: points });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/invoice
   * Emite una factura electrónica para una venta existente.
   *
   * Body: { saleId: string }
   */
  async emitInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { saleId } = req.body;

      if (!saleId) {
        throw AppError.badRequest("Se requiere saleId", "MISSING_SALE_ID");
      }

      const result = await issueInvoice({
        saleId,
        tenantId: req.user.tenantId,
      });

      if (result.success) {
        res.json({
          success: true,
          data: {
            cae: result.cae,
            caeVto: result.caeVto,
            cbteNro: result.cbteNro,
          },
        });
      } else {
        res.status(422).json({
          success: false,
          error: "Comprobante rechazado por AFIP",
          details: result.errors,
        });
      }
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/sync-points-of-sale
   * Sincroniza los puntos de venta desde ARCA.
   */
  async syncPointsOfSale(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const points = await syncPointsOfSale(req.user.tenantId);
      res.json({
        success: true,
        data: points,
        message: `${points.length} puntos de venta sincronizados`,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/afip/reprocess
   * Re-genera QR + PDF y reenvía email para una venta ya autorizada.
   *
   * Body: { saleId: string }
   */
  async reprocessInvoice(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { saleId } = req.body;

      if (!saleId) {
        throw AppError.badRequest("Se requiere saleId", "MISSING_SALE_ID");
      }

      const result = await processInvoice(saleId, req.user.tenantId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/afip/status
   * Devuelve el estado general de la configuración AFIP del tenant.
   */
  async getStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const tenantId = req.user.tenantId;
      const [credentials, mode, points] = await Promise.all([
        afipRepository.findCredentials(tenantId),
        afipRepository.getTenantAfipMode(tenantId),
        afipRepository.findPointsOfSale(tenantId),
      ]);

      let tokenStatus: "valid" | "expired" | "none" = "none";
      if (credentials) {
        const token = await afipRepository.findToken(credentials.id);
        if (token) {
          tokenStatus = token.expirationTime.getTime() > Date.now() ? "valid" : "expired";
        }
      }

      res.json({
        success: true,
        data: {
          mode,
          credentialsConfigured: !!credentials,
          tokenStatus,
          pointsOfSale: points.length,
          activePointsOfSale: points.filter((p) => p.active).length,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};
