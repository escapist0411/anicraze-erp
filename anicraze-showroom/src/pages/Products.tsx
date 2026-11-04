import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react'
import CatalogueImage from '../components/CatalogueImage'
import { catalogueCategories, catalogueFranchises, catalogueProducts, type CatalogueProduct } from '../data/catalogue'
import { usePageMeta } from '../hooks/usePageMeta'
import { useReducedMotion } from '../hooks/useReducedMotion'
import '../catalogue.css'

const batchSize = 24

function ProductPreview({ product, onClose }: { product: CatalogueProduct | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (product && !dialog.current?.open) {
      dialog.current?.showModal()
      close.current?.focus({ preventScroll: true })
    } else if (!product && dialog.current?.open) dialog.current.close()
  }, [product])
  return <dialog
    ref={dialog}
    className="product-preview cat-preview"
    aria-labelledby="catalogue-preview-name"
    onClose={onClose}
    onCancel={onClose}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}
  >{product && <div className="cat-preview-body">
    <button ref={close} className="cat-close" aria-label="Close product preview" onClick={onClose}><X size={21}/></button>
    <div className={`cat-preview-visual ${product.images[0].isolation === 'photo-retained' ? 'cat-photo' : ''}`}>
      <CatalogueImage image={product.images[0]} variant="detail" priority sizes="(max-width: 700px) 80vw, 440px"/>
    </div>
    <span className="eyebrow">{product.franchise}</span>
    <h2 id="catalogue-preview-name">{product.name}</h2>
    <p>{product.category} · A closer look at the supplied collection.</p>
    <Link className="button button-light" to={'/products/' + product.slug} onClick={onClose}>Explore this piece <ArrowUpRight size={17}/></Link>
  </div>}</dialog>
}

function ProductCard({ product, index, onPreview, tilt }: {
  product: CatalogueProduct
  index: number
  onPreview: (product: CatalogueProduct) => void
  tilt: boolean
}) {
  const visual = useRef<HTMLAnchorElement>(null)
  const image = product.images[0]
  function move(event: React.PointerEvent<HTMLAnchorElement>) {
    if (!tilt || event.pointerType !== 'mouse') return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--cat-tilt-x', `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 5}deg`)
    event.currentTarget.style.setProperty('--cat-tilt-y', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 6}deg`)
  }
  function resetTilt() {
    visual.current?.style.setProperty('--cat-tilt-x', '0deg')
    visual.current?.style.setProperty('--cat-tilt-y', '0deg')
  }
  return <article className="catalogue-product cat-card">
    <Link
      ref={visual}
      className={`catalogue-image cat-card-media ${image.isolation === 'photo-retained' ? 'cat-photo' : ''}`}
      to={'/products/' + product.slug}
      onPointerMove={move}
      onPointerLeave={resetTilt}
      onBlur={resetTilt}
      aria-label={'Explore ' + product.name}
    >
      <span className="cat-card-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
      <CatalogueImage image={image}/>
      {product.images.length > 1 && <span className="cat-image-count">{product.images.length} views</span>}
      <span className="cat-card-explore" aria-hidden="true"><ArrowUpRight size={18}/></span>
    </Link>
    <div className="cat-card-meta">
      <div><span className="eyebrow">{product.franchise}</span><h2><Link to={'/products/' + product.slug}>{product.name}</Link></h2><p>{product.category}</p></div>
      <button className="cat-preview-button" aria-label={'Quick preview ' + product.name} onClick={() => onPreview(product)}><ArrowUpRight size={19}/></button>
    </div>
  </article>
}

export default function Products() {
  const [params, setParams] = useSearchParams()
  const [preview, setPreview] = useState<CatalogueProduct | null>(null)
  const [visibleCount, setVisibleCount] = useState(batchSize)
  const reduced = useReducedMotion()
  const [finePointer, setFinePointer] = useState(false)
  const search = params.get('q') || ''
  const category = params.get('category') || ''
  const franchise = params.get('franchise') || params.get('universe') || ''
  const deferredSearch = useDeferredValue(search)
  const hero = catalogueProducts.find(product => product.heroId === 'kakashi-hatake') || catalogueProducts.find(product => product.images[0].isolation === 'clean') || catalogueProducts[0]
  const filtered = catalogueProducts.filter(product =>
    (!category || product.category === category) &&
    (!franchise || product.franchise === franchise) &&
    `${product.name} ${product.franchise} ${product.category}`.toLocaleLowerCase().includes(deferredSearch.trim().toLocaleLowerCase())
  )
  const activeFilters = Boolean(search || category || franchise)

  usePageMeta('Explore the collection', 'Explore the complete ANICRAZE visual collection. Find figures, character pieces, and collectibles, then enquire about availability.')
  useEffect(() => { setVisibleCount(batchSize) }, [search, category, franchise])
  useEffect(() => {
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setFinePointer(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  function updateFilter(key: 'q' | 'category' | 'franchise', value: string) {
    const next = new URLSearchParams(params)
    if (key === 'franchise') next.delete('universe')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  function resetFilters() { setParams({}, { replace: true }) }

  return <main id="main-content" className="cat-page inner-page">
    <header className="cat-hero">
      <div className="cat-hero-copy"><span className="eyebrow"><i className="status-dot"/> THE ANICRAZE COLLECTION</span><h1>Explore<br/><em>the collection.</em></h1><p>For the characters you know.<br/>And the pieces you haven’t met yet.</p><a href="#collection" className="cat-hero-link">Find your next favourite <ArrowDown size={16}/></a></div>
      {hero && <div className="cat-hero-object" aria-hidden="true"><span className="cat-hero-orbit"/><span className="cat-hero-word">COLLECT</span><CatalogueImage image={hero.images[0]} decorative priority sizes="(max-width: 700px) 170px, 360px"/><span className="cat-hero-caption">A WORLD WORTH COLLECTING</span></div>}
      <span className="cat-hero-number" aria-hidden="true">{String(catalogueProducts.length).padStart(2, '0')} / PIECES TO DISCOVER</span>
    </header>

    <section id="collection" className="cat-collection" aria-label="Browse the complete collection">
      <div className="cat-tools">
        <label className="cat-search"><Search size={19}/><input aria-label="Search collection" type="search" placeholder="Character, world, or kind of collectible…" value={search} onChange={event => updateFilter('q', event.target.value)}/>{search && <button aria-label="Clear search" onClick={() => updateFilter('q', '')}><X size={17}/></button>}</label>
        <label className="cat-franchise"><span>WORLD</span><select aria-label="Franchise" value={franchise} onChange={event => updateFilter('franchise', event.target.value)}><option value="">All worlds</option>{catalogueFranchises.map(world => <option key={world} value={world}>{world}</option>)}</select></label>
      </div>
      <div className="cat-category-rail" role="group" aria-label="Category"><button aria-pressed={!category} className={!category ? 'is-active' : ''} onClick={() => updateFilter('category', '')}>All products<span>{catalogueProducts.length}</span></button>{catalogueCategories.map(item => <button key={item} aria-pressed={category === item} className={category === item ? 'is-active' : ''} onClick={() => updateFilter('category', item)}>{item}<span>{catalogueProducts.filter(product => product.category === item).length}</span></button>)}</div>
      <div className="cat-results"><p className="result-count" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'product' : 'products'}{activeFilters && <span> · your selection</span>}</p>{activeFilters ? <button className="cat-reset" onClick={resetFilters}>Reset Filters <X size={13}/></button> : <span className="cat-browse-note">Look closer. Find your favourite.</span>}</div>
      <div className="cat-grid" aria-busy={search !== deferredSearch}>{filtered.slice(0, visibleCount).map((product, index) => <ProductCard key={product.id} product={product} index={index} onPreview={setPreview} tilt={finePointer && !reduced}/>)}</div>
      {!filtered.length && <div className="cat-empty"><span className="eyebrow">A DIFFERENT SEARCH, A NEW DISCOVERY</span><h2>No products found</h2><p>Try another character, world, or category.</p><button className="text-link" onClick={resetFilters}>Reset Filters <ArrowRight size={17}/></button></div>}
      {filtered.length > visibleCount && <div className="cat-load-more"><span>Showing {Math.min(visibleCount, filtered.length)} of {filtered.length} products</span><button className="button cat-load-button" onClick={() => setVisibleCount(count => count + batchSize)}>Load more products <ArrowDown size={17}/></button></div>}
      {filtered.length > 0 && filtered.length <= visibleCount && <p className="cat-endnote">You’ve seen this collection. <Link to="/contact">Tell us what caught your eye <ArrowUpRight size={14}/></Link></p>}
    </section>
    <ProductPreview product={preview} onClose={() => setPreview(null)}/>
  </main>
}
