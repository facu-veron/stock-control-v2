import { prisma } from "../../lib/prisma.js";
import type { AccessTicket, AfipCertificateData } from "./domain/afip.types.js";

export const afipRepository = {
  // ── Credenciales ──────────────────────────────────────────────────────────

  async findCredentials(tenantId: string): Promise<AfipCredentialRow | null> {
    return prisma.afipCredential.findUnique({
      where: { tenantId },
    });
  },

  async upsertCredentials(
    tenantId: string,
    data: AfipCertificateData & { service?: string },
  ): Promise<AfipCredentialRow> {
    return prisma.afipCredential.upsert({
      where: { tenantId },
      create: {
        tenantId,
        certPem: data.certPem,
        keyPem: data.keyPem,
        service: data.service ?? "wsfe",
      },
      update: {
        certPem: data.certPem,
        keyPem: data.keyPem,
        service: data.service ?? "wsfe",
      },
    });
  },

  async deleteCredentials(tenantId: string): Promise<void> {
    // Borrar token asociado primero
    const cred = await prisma.afipCredential.findUnique({
      where: { tenantId },
      select: { id: true },
    });
    if (cred) {
      await prisma.afipToken.deleteMany({ where: { credentialId: cred.id } });
      await prisma.afipCredential.delete({ where: { tenantId } });
    }
  },

  // ── Tokens ────────────────────────────────────────────────────────────────

  async findToken(credentialId: string): Promise<AfipTokenRow | null> {
    return prisma.afipToken.findUnique({
      where: { credentialId },
    });
  },

  async upsertToken(
    credentialId: string,
    ticket: AccessTicket,
  ): Promise<AfipTokenRow> {
    return prisma.afipToken.upsert({
      where: { credentialId },
      create: {
        credentialId,
        token: ticket.token,
        sign: ticket.sign,
        generationTime: ticket.generationTime,
        expirationTime: ticket.expirationTime,
        rawXml: ticket.rawXml,
      },
      update: {
        token: ticket.token,
        sign: ticket.sign,
        generationTime: ticket.generationTime,
        expirationTime: ticket.expirationTime,
        rawXml: ticket.rawXml,
      },
    });
  },

  // ── Puntos de venta ───────────────────────────────────────────────────────

  async findPointsOfSale(tenantId: string) {
    return prisma.afipPointOfSale.findMany({
      where: { tenantId },
      orderBy: { ptoVta: "asc" },
    });
  },

  async syncPointsOfSale(
    tenantId: string,
    points: { ptoVta: number; description?: string; active: boolean }[],
  ) {
    // Upsert cada punto de venta
    await Promise.all(
      points.map((p) =>
        prisma.afipPointOfSale.upsert({
          where: { tenantId_ptoVta: { tenantId, ptoVta: p.ptoVta } },
          create: {
            tenantId,
            ptoVta: p.ptoVta,
            description: p.description,
            active: p.active,
          },
          update: {
            description: p.description,
            active: p.active,
          },
        }),
      ),
    );
  },

  // ── Tenant AFIP mode ──────────────────────────────────────────────────────

  async getTenantAfipMode(tenantId: string): Promise<string> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { mode: true },
    });
    return tenant?.mode ?? "HOMOLOGACION";
  },
};

// ── Row types ───────────────────────────────────────────────────────────────

interface AfipCredentialRow {
  id: string;
  tenantId: string;
  certPem: string;
  keyPem: string;
  service: string;
  createdAt: Date;
  updatedAt: Date;
}

interface AfipTokenRow {
  id: string;
  credentialId: string;
  token: string;
  sign: string;
  generationTime: Date;
  expirationTime: Date;
  rawXml: string | null;
  createdAt: Date;
  updatedAt: Date;
}
