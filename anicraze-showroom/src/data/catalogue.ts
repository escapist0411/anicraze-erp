import manifest from './catalogue.json'

export interface CatalogueImageVariant {
  src: string
  width: number
  height: number
}

export interface CatalogueImage {
  sourceIndex: number
  sourceFilename: string
  src: string
  thumbnail: string
  card: string
  detail: string
  width: number
  height: number
  aspectRatio: number
  isolation: 'clean' | 'photo-retained'
  variants: CatalogueImageVariant[]
  alt: string
}

export interface CatalogueProduct {
  id: string
  slug: string
  name: string
  franchise: string
  category: string
  identityStatus: 'confident' | 'uncertain'
  qualityStatus: string
  manualRetouchRecommended: boolean
  heroId?: string
  images: CatalogueImage[]
  aspectRatio: number
  description?: string
}

interface CatalogueManifest {
  version: number
  sourceCount: number
  products: CatalogueProduct[]
  sources: unknown[]
}

// This independently loaded presentation catalogue never reads ERP data.
export const catalogue = manifest as CatalogueManifest
export const catalogueProducts = catalogue.products
export const catalogueCategories = [...new Set(catalogueProducts.map(product => product.category))].sort()
export const catalogueFranchises = [...new Set(catalogueProducts.map(product => product.franchise))].sort()

export function findCatalogueProduct(slug: string | undefined) {
  return catalogueProducts.find(product => product.slug === slug || product.id === slug || product.heroId === slug)
}
