import { AppError } from "../../../shared/errors/app-error.js";
import { productsRepository, type UpdateProductData } from "../products.repository.js";

export async function updateProduct(id: string, tenantId: string, input: UpdateProductData) {
  const product = await productsRepository.findById(id, tenantId);
  if (!product) {
    throw AppError.notFound("Producto");
  }

  if (input.sku && input.sku !== product.sku) {
    const existing = await productsRepository.findBySku(input.sku, tenantId);
    if (existing) {
      throw AppError.conflict("El SKU ya existe para este tenant", "DUPLICATE_SKU");
    }
  }

  return productsRepository.update(id, tenantId, input);
}
