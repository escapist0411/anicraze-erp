import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import CatalogueImage from '../components/CatalogueImage'
import { findCatalogueProduct } from '../data/catalogue'
import { usePageMeta } from '../hooks/usePageMeta'
import '../catalogue.css'

export default function CatalogueDetail() {
  const { slug } = useParams()
  const product = findCatalogueProduct(slug)
  const [selected, setSelected] = useState(0)
  usePageMeta(product?.name || 'Piece not found', product ? `Take a closer look at ${product.name} in the ANICRAZE collection and enquire about availability.` : 'Find your next favourite piece in the ANICRAZE collection.')

  if (!product) return <main id="main-content" className="inner-page cat-missing"><span className="eyebrow">A DIFFERENT UNIVERSE</span><h1>This piece isn’t<br/><em>in this collection.</em></h1><Link className="text-link" to="/products"><ArrowLeft size={17}/> Explore all products</Link></main>
  const image = product.images[Math.min(selected, product.images.length - 1)]
  return <main id="main-content" className="inner-page cat-detail">
    <Link className="text-link cat-back" to="/products"><ArrowLeft size={17}/> Back to the collection</Link>
    <div className="cat-detail-layout">
      <div className="cat-detail-gallery">
        <div className={`cat-detail-visual ${image.isolation === 'photo-retained' ? 'cat-photo' : ''}`}><span className="cat-detail-orbit" aria-hidden="true"/><CatalogueImage key={image.src} image={image} variant="detail" priority sizes="(max-width: 700px) 88vw, 50vw" className="cat-detail-image"/></div>
        {product.images.length > 1 && <div className="cat-gallery-thumbs" role="group" aria-label="Product photographs">{product.images.map((photo, index) => <button key={photo.src} className={selected === index ? 'is-selected' : ''} onClick={() => setSelected(index)} aria-label={`View photograph ${index + 1}`} aria-pressed={selected === index}><CatalogueImage image={photo} variant="thumbnail" sizes="76px" decorative/></button>)}</div>}
        <span className="cat-photo-caption">SUPPLIED COLLECTION PHOTOGRAPH{product.images.length > 1 ? ` · ${selected + 1} / ${product.images.length}` : ''}</span>
      </div>
      <div className="cat-detail-copy">
        <span className="eyebrow">{product.franchise}</span><h1>{product.name}</h1><span className="cat-detail-category">{product.category}</span>
        <p>{product.description || 'A closer look at a piece from our supplied collection. Discover its details, then talk to us about making it part of yours.'}</p>
        <p className="cat-availability">Please enquire for current availability, pricing, size, and product details. Photographs show the supplied merchandise.</p>
        <Link className="button button-light" to={'/contact?product=' + encodeURIComponent(product.name)}>Enquire about this piece <ArrowUpRight size={17}/></Link>
        <span className="cat-detail-note">A conversation away. No online checkout.</span>
        {product.identityStatus === 'uncertain' && <p className="cat-identity-note">Listed by its visual description. Ask us to confirm the exact character or edition.</p>}
        <Link className="cat-world-link" to={'/products?franchise=' + encodeURIComponent(product.franchise)}>More from {product.franchise} <ArrowUpRight size={15}/></Link>
      </div>
    </div>
  </main>
}
