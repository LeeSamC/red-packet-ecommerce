import {PackageOpen} from 'lucide-react'
import type {Product} from '../../modules/product/product.api'

export default function ProductImage({product}: {product: Product}){
    const media = product.media.find(item => /^(https?:\/\/|\/(?!\/))/.test(item.storageKey))

    return (
        <div className='shop-product-image'>
            <PackageOpen size={52} strokeWidth={1} aria-hidden='true' />
            {media && <img key={media.storageKey} src={media.storageKey} alt={media.altText ?? product.name} loading='lazy' onError={event => {event.currentTarget.hidden = true}} />}
        </div>
    )
}
