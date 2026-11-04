import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, MoveDown } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import products from '../data/products.json'
import ProductImage from './ProductImage'
import { useReducedMotion } from '../hooks/useReducedMotion'

gsap.registerPlugin(ScrollTrigger)
const HeroScene=lazy(()=>import('../three/HeroScene'))
class SceneBoundary extends Component<{children:ReactNode;onError:()=>void},{failed:boolean}> {
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.onError()}
 render(){return this.state.failed?null:this.props.children}
}

export default function Showroom(){
 const section=useRef<HTMLElement>(null)
 const reduced=useReducedMotion()
 const [progress,setProgress]=useState(0)
 const [enabled,setEnabled]=useState(false)
 const [visible,setVisible]=useState(true)
 const [ready,setReady]=useState(false)
 const [failed,setFailed]=useState(false)
 const [mobile,setMobile]=useState(()=>window.innerWidth<760)
 const index=Math.min(9,Math.floor(progress/.88*10))
 const product=products[index]
 const assembled=progress>.9
 useEffect(()=>{
  const query=window.matchMedia('(max-width:759px)');const change=()=>setMobile(query.matches);query.addEventListener('change',change)
  return()=>query.removeEventListener('change',change)
 },[])
 useEffect(()=>{
  const el=section.current;if(!el)return
  const trigger=ScrollTrigger.create({trigger:el,start:'top top',end:'bottom bottom',onUpdate:self=>setProgress(self.progress)})
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'100px'})
  observer.observe(el);return()=>{trigger.kill();observer.disconnect()}
 },[])
 useEffect(()=>{
  if(reduced || new URLSearchParams(location.search).get('webgl')==='off')return
  const connection=(navigator as Navigator&{connection?:{saveData:boolean}}).connection
  if(connection?.saveData)return
  const timer=setTimeout(()=>setEnabled(true),700);return()=>clearTimeout(timer)
 },[reduced])
 useEffect(()=>{const next=products[Math.min(index+1,9)];const image=new Image();image.src=mobile?next.small:next.image;return()=>{image.onload=null}},[index,mobile])
 const fallback=failed||reduced||!enabled||!ready
 function next(){const el=section.current;if(!el)return;const position=Math.min(.96,(index+1)/10*.88);window.scrollTo({top:el.offsetTop+(el.offsetHeight-window.innerHeight)*position,behavior:reduced?'instant':'smooth'})}
 return <section ref={section} className={`showroom ${assembled?'is-assembled':''} ${progress>.055?'has-story':''} ${reduced?'motion-reduced':''}`} aria-labelledby="hero-title" style={{'--product-accent':product.accent} as React.CSSProperties}>
  <div className="showroom-sticky">
   <span className="showroom-wordmark" aria-hidden="true">ANICRAZE</span>
   <div className="showroom-atmosphere" aria-hidden="true"/>
   <div className={`hero-copy ${progress>.055?'has-progress':''}`}>
    <span className="eyebrow"><i className="status-dot"/> NOT JUST A COLLECTION. A CONNECTION.</span>
    <h1 id="hero-title">Your world.<br/><span>Your fandom.</span></h1>
    <p>Some stories stay with you.<br/>Bring a piece of yours home.</p>
    <Link className="button button-light" to="/products">Explore the collection <ArrowUpRight size={17}/></Link>
   </div>
   <div className={`story-copy ${progress>.055&&!assembled?'is-visible':''}`} aria-hidden={progress<=.055||assembled}>
    <span className="eyebrow">A CLOSER LOOK / {String(index+1).padStart(2,'0')}</span>
    <div key={product.id} className="story-content"><span className="story-universe">{product.universe}</span><h2>{product.name}</h2><p>{product.story}</p><Link tabIndex={progress>.055&&!assembled?0:-1} to={'/products/'+product.id}>Meet this piece <ArrowUpRight size={17}/></Link></div>
   </div>
   <div className={`scene-fallback ${fallback?'is-visible':''}`} aria-hidden="true"><ProductImage key={product.id} product={product} priority={index===0}/><span className="object-shadow"/></div>
   {enabled&&!reduced&&!failed&&<div className="webgl-stage" aria-hidden="true"><SceneBoundary onError={()=>setFailed(true)}><Suspense fallback={null}><HeroScene progress={progress} mobile={mobile} visible={visible} onReady={()=>setReady(true)} onFailure={()=>setFailed(true)}/></Suspense></SceneBoundary></div>}
   <div className={`assembly-copy ${assembled?'is-visible':''}`} aria-hidden={!assembled}><span className="eyebrow">DIFFERENT WORLDS. ONE OBSESSION.</span><h2>Find your<br/><em>people.</em></h2><Link className="text-link" to="/products" tabIndex={assembled?0:-1}>Find your next favourite <ArrowUpRight size={17}/></Link></div>
   <div className="showroom-bottom"><a className="scroll-hint" href="#collections"><MoveDown size={21}/><span>SCROLL TO DISCOVER<br/><small>Or skip to the collection</small></span></a><div className="scene-counter"><span>{String(index+1).padStart(2,'0')}</span><div className="progress-track"><i style={{transform:`scaleX(${Math.max(.05,progress)})`}}/></div><span>10</span></div><button className="next-object" onClick={next} disabled={assembled} aria-label="Scroll to next featured product"><ArrowDown size={19}/></button></div>
  </div>
  <div className="sr-only"><p>Ten selected collectible figures. Continue below or use the skip link to browse the collection.</p><ol>{products.map(p=><li key={p.id}>{p.name} — {p.universe}</li>)}</ol></div>
 </section>
}
