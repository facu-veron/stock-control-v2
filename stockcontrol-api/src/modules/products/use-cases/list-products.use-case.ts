import { productsRepository, type ProductFilters } from "../products.repository.js";

export async function listProducts(filters: ProductFilters) {
  return productsRepository.findMany(filters);
}
