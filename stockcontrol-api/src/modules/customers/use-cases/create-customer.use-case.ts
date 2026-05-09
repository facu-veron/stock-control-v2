import { AppError } from "../../../shared/errors/app-error.js";
import { customersRepository, type CreateCustomerData } from "../customers.repository.js";

export async function createCustomer(data: CreateCustomerData) {
  const existing = await customersRepository.findByDocument(
    data.documentType,
    data.documentNumber,
    data.tenantId,
  );
  if (existing) {
    throw AppError.conflict(
      `Ya existe un cliente con ese ${data.documentType}`,
      "DUPLICATE_DOCUMENT",
    );
  }
  return customersRepository.create(data);
}
