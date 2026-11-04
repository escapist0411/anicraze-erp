import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
export function usePageMeta(title:string,description:string) {
 const {pathname}=useLocation()
 useEffect(()=>{document.title=title+' — ANICRAZE';document.querySelector('meta[name="description"]')?.setAttribute('content',description);document.querySelector('meta[property="og:title"]')?.setAttribute('content',title+' — ANICRAZE');document.querySelector('meta[property="og:description"]')?.setAttribute('content',description);document.querySelector('meta[property="og:url"]')?.setAttribute('content','https://anicraze.com'+pathname);document.querySelector('link[rel="canonical"]')?.setAttribute('href','https://anicraze.com'+pathname)},[title,description,pathname])
}
