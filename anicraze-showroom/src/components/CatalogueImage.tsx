import type { CSSProperties } from 'react'
import type { CatalogueImage as ImageData } from '../data/catalogue'

interface Props {
  image: ImageData
  className?: string
  priority?: boolean
  variant?: 'thumbnail' | 'card' | 'detail'
  sizes?: string
  decorative?: boolean
  style?: CSSProperties
}

export default function CatalogueImage({
  image,
  className = '',
  priority = false,
  variant = 'card',
  sizes = '(max-width: 600px) 43vw, (max-width: 1000px) 43vw, 28vw',
  decorative = false,
  style,
}: Props) {
  const variants = [...image.variants].sort((a, b) => a.width - b.width)
  const srcSet = variants.map(item => `${item.src} ${item.width}w`).join(', ')
  return <img
    className={className}
    style={style}
    src={image[variant]}
    srcSet={srcSet || undefined}
    sizes={srcSet ? sizes : undefined}
    width={image.width}
    height={image.height}
    alt={decorative ? '' : image.alt}
    aria-hidden={decorative || undefined}
    loading={priority ? 'eager' : 'lazy'}
    fetchPriority={priority ? 'high' : 'auto'}
    decoding="async"
  />
}
