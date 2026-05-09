import { prisma } from "../../lib/prisma.js";

export interface UpsertSettingsData {
  businessName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessWebsite?: string;
  defaultTaxRate?: number;
  invoicePrefix?: string;
  invoiceStartNumber?: number;
  salePrefix?: string;
  lowStockAlert?: boolean;
  negativeStockAllowed?: boolean;
  autoReduceStock?: boolean;
  pricesIncludeTax?: boolean;
  allowPriceModification?: boolean;
  theme?: string;
  language?: string;
  dateFormat?: string;
  currency?: string;
  currencySymbol?: string;
  emailNotifications?: boolean;
  lowStockNotifications?: boolean;
}

export const settingsRepository = {
  async findByTenantId(tenantId: string) {
    return prisma.tenantSettings.findUnique({ where: { tenantId } });
  },

  async upsert(tenantId: string, data: UpsertSettingsData) {
    return prisma.tenantSettings.upsert({
      where: { tenantId },
      update: data,
      create: { tenantId, ...data },
    });
  },
};
