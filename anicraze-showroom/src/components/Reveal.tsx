import { useEffect, useRef, type ReactNode } from 'react'
export function Reveal({children,className=''}:{children:ReactNode;className?:string}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=ref.current;if(!el)return;const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){el.classList.add('is-revealed');observer.unobserve(el)}},{threshold:.08});observer.observe(el);return()=>observer.disconnect()},[])
 return <div ref={ref} className={`reveal ${className}`}>{children}</div>
}
