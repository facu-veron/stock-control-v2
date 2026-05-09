import { AppError } from "../../../shared/errors/app-error.js";
import { productsRepository } from "../products.repository.js";

export async function deleteProduct(id: string, tenantId: string) {
  const product = await productsRepository.findById(id, tenantId);
  if (!product) {
    throw AppError.notFound("Producto");
  }

  return productsRepository.delete(id, tenantId);
}
