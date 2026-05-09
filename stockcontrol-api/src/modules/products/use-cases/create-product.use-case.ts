import { AppError } from "../../../shared/errors/app-error.js";
import { productsRepository, type CreateProductData } from "../products.repository.js";

export async function createProduct(input: CreateProductData) {
  if (input.sku) {
    const existing = await productsRepository.findBySku(input.sku, input.tenantId);
    if (existing) {
      throw AppError.conflict("El SKU ya existe para este tenant", "DUPLICATE_SKU");
    }
  }

  return productsRepository.create(input);
}
