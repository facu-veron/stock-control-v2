import type { Request } from "express";

export interface TenantContext {
  tenantId: string;
  userId: string;
  role: "ADMIN" | "EMPLOYEE";
}

export interface AuthenticatedRequest extends Request {
  user: TenantContext;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
