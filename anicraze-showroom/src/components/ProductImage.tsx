import type { CSSProperties } from 'react'
import products from '../data/products.json'
export type Product=typeof products[number]
export default function ProductImage({product,priority=false,className='',style}:{product:Product;priority?:boolean;className?:string;style?:CSSProperties}){
 return <img className={className} style={style} src={product.image} srcSet={product.variants.map(image=>`${image.src} ${image.width}w`).join(', ')} sizes="(max-width: 700px) 75vw, 42vw" width={product.width} height={product.height} alt={product.alt} loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'auto'} decoding="async"/>
}
