export interface TenantSettings {
  id?: string;
  businessName: string | null;
  businessAddress: string | null;
  businessPhone: string | null;
  businessEmail: string | null;
  businessWebsite: string | null;
  defaultTaxRate: number | null;
  invoicePrefix: string | null;
  invoiceStartNumber: number | null;
  salePrefix: string | null;
  lowStockAlert: boolean;
  negativeStockAllowed: boolean;
  autoReduceStock: boolean;
  pricesIncludeTax: boolean;
  allowPriceModification: boolean;
  currency: string | null;
  currencySymbol: string | null;
}

export interface SettingsFormData {
  businessName?: string;
  businessAddress?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessWebsite?: string;
  defaultTaxRate?: number;
  invoicePrefix?: string;
  salePrefix?: string;
  lowStockAlert?: boolean;
  negativeStockAllowed?: boolean;
  autoReduceStock?: boolean;
  pricesIncludeTax?: boolean;
  currency?: string;
  currencySymbol?: string;
}
