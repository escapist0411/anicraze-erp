import type { QueryClient } from '@tanstack/react-query';

// Catalogue identity and prices also drive these stock, POS and report views.
export async function invalidateProductDomain(client: QueryClient) {
  await Promise.all(['products', 'product', 'product-master', 'product-stock-summary', 'inventory',
    'dashboard', 'shop-products', 'pos-search', 'reports', 'report', 'stores', 'employee'].map(key =>
    client.invalidateQueries({ queryKey: [key] })));
}

export const activeCatalogueKey = ['products', 'catalogue', 'ACTIVE'] as const;
