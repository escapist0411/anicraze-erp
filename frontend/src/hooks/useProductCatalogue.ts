import { useQuery } from '@tanstack/react-query';
import { productsService } from '@/services/products.service';
import { activeCatalogueKey } from '@/lib/product-domain';

/** The complete active catalogue, shared by all operational product pickers. */
export function useProductCatalogue() {
  return useQuery({ queryKey: activeCatalogueKey, queryFn: () => productsService.listAll({ status: 'ACTIVE' }) });
}
