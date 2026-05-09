import bcrypt from "bcryptjs";
import { AppError } from "../../../shared/errors/app-error.js";
import { employeesRepository, type CreateEmployeeData } from "../employees.repository.js";

export async function createEmployee(data: CreateEmployeeData) {
  const existing = await employeesRepository.findByEmail(data.email, data.tenantId);
  if (existing) {
    throw AppError.conflict("Ya existe un empleado con ese email", "DUPLICATE_EMAIL");
  }
  const hashedPassword = await bcrypt.hash(data.password, 12);
  return employeesRepository.create({ ...data, password: hashedPassword });
}
