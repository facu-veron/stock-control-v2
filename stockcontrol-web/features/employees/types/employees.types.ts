export type Role = "ADMIN" | "EMPLOYEE";

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: Role;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  phone: string | null;
  active: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmployeeFormData {
  name: string;
  email: string;
  password?: string;
  role?: Role;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
}

export interface EmployeeFilters {
  page?: number;
  limit?: number;
  search?: string;
  active?: boolean;
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  EMPLOYEE: "Empleado",
};
