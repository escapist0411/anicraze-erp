import { ArrowDown, ArrowUpRight, MapPin, MoveRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import Showroom from '../components/Showroom'
import ProductImage from '../components/ProductImage'
import { Reveal } from '../components/Reveal'
import { usePageMeta } from '../hooks/usePageMeta'
import products from '../data/products.json'
import { locations, locationAnchor } from '../data/locations'
import { branchImages } from '../data/branch-images'

export default function Home(){
 usePageMeta('Your world. Your fandom.','Explore ANICRAZE anime figures and collectibles. Discover the collection and visit our Pune shops.')
 return <main id="main-content"><Showroom/>
  <section id="collections" className="collections section-pad">
   <Reveal className="section-heading"><div><span className="eyebrow">THE WORLDS WE LOVE</span><h2>Small objects.<br/><span>Big obsessions.</span></h2></div><p>The characters. The moments. The feeling.<br/>A collection that feels like you.</p></Reveal>
   <div className="collection-grid">
    <Reveal className="collection-card large"><Link to="/products?universe=Naruto"><div className="collection-backdrop">忍</div><ProductImage product={products[1]}/><div className="collection-card-caption"><span>UNIVERSE 01</span><h3>Naruto</h3><ArrowUpRight/></div></Link></Reveal>
    <Reveal className="collection-card"><Link to="/products?universe=One%20Piece"><div className="collection-backdrop">海</div><ProductImage product={products[3]}/><div className="collection-card-caption"><span>UNIVERSE 02</span><h3>One Piece</h3><ArrowUpRight/></div></Link></Reveal>
    <Reveal className="collection-card"><Link to="/products?universe=Demon%20Slayer"><div className="collection-backdrop">炎</div><ProductImage product={products[5]}/><div className="collection-card-caption"><span>UNIVERSE 03</span><h3>Demon Slayer</h3><ArrowUpRight/></div></Link></Reveal>
   </div>
   <Link className="text-link dark-link" to="/categories">Explore categories <ArrowUpRight size={17}/></Link>
  </section>
  <section className="featured section-pad">
   <Reveal className="section-heading"><div><span className="eyebrow">THE COLLECTOR’S EDIT</span><h2>Hard to scroll past.<br/><span>Harder to forget.</span></h2></div><Link className="text-link" to="/products">View collection <ArrowUpRight size={17}/></Link></Reveal>
   <div className="featured-rail" tabIndex={0} aria-label="Featured collectibles, scroll horizontally">{[products[6],products[7],products[9],products[4]].map((p,i)=><Link className="featured-product" key={p.id} to={'/products/'+p.id} style={{'--product-accent':p.accent} as React.CSSProperties}><span className="product-number">0{i+1} / SELECTED PIECES</span><div className="featured-image"><ProductImage product={p}/><span className="featured-halo"/></div><div className="featured-product-meta"><div><span>{p.universe}</span><h3>{p.name}</h3></div><span className="circle-arrow"><ArrowUpRight size={20}/></span></div></Link>)}</div>
   <p className="rail-note">A first look at the collection <MoveRight size={16}/><span>Availability? Just ask us.</span></p>
  </section>
  <section className="brand-statement section-pad"><Reveal><span className="eyebrow">MORE THAN WHAT’S ON YOUR SHELF.</span><p>It’s the story<br/>you <em>carry.</em></p><div className="statement-detail"><span className="red-line"/><span>For the scene you replay.<br/>The character you root for.<br/>The world you return to.</span></div></Reveal><ProductImage className="statement-figure" product={products[2]}/></section>
  <section className="shops-preview section-pad"><Reveal className="section-heading"><div><span className="eyebrow">FROM YOUR SCREEN. TO YOUR CITY.</span><h2>Meet us<br/><span>in the real world.</span></h2></div><div><p>Find your people. Find your next piece.<br/>Visit ANICRAZE in Pune.</p><Link className="text-link dark-link" to="/shops">Find your ANICRAZE <ArrowUpRight size={17}/></Link></div></Reveal>
   <div className="shop-preview-grid">{locations.slice(0,2).map((s,i)=>{const image=branchImages[i];return <Reveal key={s.name}><Link className="shop-preview-card" to={'/shops#'+locationAnchor(s.name)}><div className="branch-image"><img className="branch-photo" src={image.src} srcSet={image.variants.map(variant=>`${variant.src} ${variant.width}w`).join(', ')} sizes="(max-width: 700px) 88vw, 45vw" width={image.width} height={image.height} alt={image.alt} loading="lazy" decoding="async" style={{objectPosition:image.objectPosition}}/></div><div className="shop-card-label"><div><span>{s.context.toUpperCase()} / {s.kind.toUpperCase()}</span><h3>{s.name}</h3></div><ArrowUpRight/></div></Link></Reveal>})}</div>
   <p className="branch-visual-note">Retail visuals are illustrative, not photographs of these branches.</p>
   <div className="metro-strip"><MapPin size={17}/><span>Also at Civil Court · Swargate · Kalyani Nagar · Shivaji Nagar Metro</span><Link to="/shops" aria-label="See all ANICRAZE shops"><ArrowUpRight size={20}/></Link></div>
  </section>
  <section className="enquiry-cta section-pad"><Reveal><span className="eyebrow">A PARTICULAR CHARACTER ON YOUR MIND?</span><h2>Let’s find<br/><span>your next favourite.</span></h2><Link className="button button-light" to="/contact">Tell us what you’re looking for <ArrowUpRight size={18}/></Link><p>No checkout. No guesswork. Just a conversation.</p></Reveal><span className="cta-symbol" aria-hidden="true">愛</span><a className="back-top" href="#main-content" aria-label="Back to top"><ArrowDown size={17}/></a></section>
 </main>
}
