import React, { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowUpRight, Menu, X, ArrowRight } from 'lucide-react'
import { useReducedMotion } from './hooks/useReducedMotion'
import './styles.css'

const Home = lazy(() => import('./pages/Home'))
const Pages = lazy(() => import('./pages/PreviewPages'))
const links = [['Home','/'],['Products','/products'],['Categories','/categories'],['Our Shops','/shops'],['About','/about']] as const

function Splash({ onFinish }: { onFinish: () => void }) {
  const skip = useRef<HTMLButtonElement>(null)
  useEffect(() => { const id = window.setTimeout(onFinish, 2750); skip.current?.focus({preventScroll:true}); return () => clearTimeout(id) }, [onFinish])
  return <div className="splash" role="dialog" aria-modal="true" aria-label="ANICRAZE introduction">
    <div className="intro-orbit" aria-hidden="true" />
    <div className="splash-mark"><img src="/brand/logo.webp" alt="ANICRAZE" width="360" height="130" /><span>ANIME. COLLECTIBLES. CULTURE.</span></div>
    <div className="splash-bottom"><span>A WORLD WORTH COLLECTING</span><button ref={skip} onClick={onFinish}>Skip intro <ArrowRight size={14}/></button></div>
  </div>
}

function Navigation() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()
  useEffect(() => { dialog.current?.close() }, [location.pathname])
  useEffect(() => { const update=()=>setScrolled(window.scrollY>36); update(); window.addEventListener('scroll',update,{passive:true}); return()=>window.removeEventListener('scroll',update) }, [])
  return <><header className={`navigation ${scrolled ? 'is-scrolled' : ''}`}>
    <Link to="/" aria-label="ANICRAZE home" className="brand"><img src="/brand/logo.webp" width="130" height="47" alt="ANICRAZE" /></Link>
    <nav className="desktop-nav" aria-label="Main">{links.map(([label,path])=><NavLink key={path} to={path} end={path==='/'}>{label}</NavLink>)}</nav>
    <Link className="nav-enquire" to="/contact">Let’s talk <ArrowUpRight size={15}/></Link>
    <button className="menu-toggle" onClick={()=>dialog.current?.showModal()} aria-label="Open navigation"><Menu size={23}/></button>
  </header>
  <dialog className="mobile-menu" ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}><div>
    <div className="mobile-menu-head"><img src="/brand/logo.webp" alt="ANICRAZE" width="120"/><button aria-label="Close navigation" onClick={()=>dialog.current?.close()}><X/></button></div>
    <nav aria-label="Mobile">{[...links,['Contact','/contact']].map(([label,path],i)=><Link key={path} to={path} onClick={()=>dialog.current?.close()}><span>0{i+1}</span>{label}<ArrowUpRight size={24}/></Link>)}</nav>
    <p>ANIME. COLLECTIBLES. CULTURE.</p>
  </div></dialog></>
}

export function Footer() {
 return <footer className="footer"><div className="footer-top"><Link to="/" aria-label="ANICRAZE home"><img src="/brand/logo.webp" alt="ANICRAZE" width="190" height="68" loading="lazy"/></Link><p>For the things<br/>you can’t help loving.</p></div><div className="footer-bottom"><span>© {new Date().getFullYear()} ANICRAZE</span><nav aria-label="Footer"><Link to="/products">Collection</Link><Link to="/shops">Our shops</Link><Link to="/contact">Enquire</Link><Link to="/privacy">Privacy</Link></nav><span>PUNE, INDIA <i className="status-dot"/></span></div></footer>
}

function RouteEffects() {
 const location=useLocation(); const reduced=useReducedMotion()
 useEffect(()=>{
   if(location.hash){const t=setTimeout(()=>document.querySelector(location.hash)?.scrollIntoView({behavior:reduced?'instant':'smooth'}),80);return()=>clearTimeout(t)}
   window.scrollTo({top:0,behavior:'instant'})
 },[location.pathname,location.hash,reduced])
 return null
}

function App() {
 const reduced=useReducedMotion()
 const [intro,setIntro]=useState(()=>{try{return !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('anicraze-intro')}catch{return false}})
 const [finish] = useState(()=>()=>{try{sessionStorage.setItem('anicraze-intro','seen')}catch{/* private browser storage can be unavailable */}setIntro(false)})
 useEffect(()=>{if(reduced)finish()},[reduced,finish])
 return <BrowserRouter><RouteEffects/>{intro&&<Splash onFinish={finish}/>}<div inert={intro}>
   <a href="#main-content" className="skip-link">Skip to content</a><Navigation/>
   <Suspense fallback={<main id="main-content" className="route-loading"><span className="eyebrow">ANICRAZE</span><p>Opening the collection…</p></main>}>
     <Routes><Route path="/" element={<Home/>}/><Route path="*" element={<Pages/>}/></Routes>
   </Suspense><Footer/>
 </div></BrowserRouter>
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>)
