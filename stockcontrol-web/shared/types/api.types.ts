export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface SingleResponse<T> {
  success: boolean;
  data: T;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
}
