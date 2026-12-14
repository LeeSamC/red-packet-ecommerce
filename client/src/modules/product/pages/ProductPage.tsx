import {useEffect, useState, type SyntheticEvent} from 'react'
import {Link, ScrollRestoration, useParams, useSearchParams} from 'react-router-dom'
import {ArrowLeft, Check, ChevronRight, LayoutGrid, LoaderCircle, Minus, Package, Plus, RefreshCw, ShieldCheck, ShoppingBag, X} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import AccountDialog from '../../../components/storefront/AccountDialog'
import CartDrawer from '../../../components/storefront/CartDrawer'
import ProductImage from '../../../components/storefront/ProductImage'
import {ApiError} from '../../../libs/api'
import {useAuthStore} from '../../../store/auth.store'
import {useAddToCart, useGetCart} from '../../cart/hooks/useCart'
import {useGetProduct} from '../hooks/useProduct'
import type {Product} from '../product.api'
import '../../../pages/Dashboard.css'
import './ProductPage.css'

const money = (amount: number) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(amount)

function ProductDetails({product, onSignIn, onViewBag}: {product: Product; onSignIn: () => void; onViewBag: () => void}){
    const [selectedImage, setSelectedImage] = useState<string | null>(null)
    const [quantity, setQuantity] = useState('1')
    const user = useAuthStore(state => state.user)
    const cart = useGetCart()
    const add = useAddToCart()
    const images = product.media.filter(media => media.mimeType.startsWith('image/') && /^(https?:\/\/|\/(?!\/))/.test(media.storageKey)).sort((a, b) => a.position - b.position)
    const activeImage = images.find(image => image.id === selectedImage) ?? images[0]
    const inStock = product.status === 'in_stock' && product.units > 0
    const inBag = cart.data?.cart.items.find(item => item.product.productId === product.productId)?.quantity ?? 0
    const remaining = Math.max(0, product.units - inBag)
    const selectedQuantity = Number(quantity)
    const validQuantity = Number.isInteger(selectedQuantity) && selectedQuantity > 0 && selectedQuantity <= remaining
    const canAdd = inStock && remaining > 0

    function changeQuantity(next: number){
        setQuantity(String(Math.min(Math.max(1, next), Math.max(1, remaining))))
        add.reset()
    }

    function addToBag(event: SyntheticEvent<HTMLFormElement>){
        event.preventDefault()
        if(!canAdd || !validQuantity || add.isPending) return
        add.reset()
        if(!user){
            onSignIn()
            return
        }
        add.mutate({productId: product.productId, quantity: selectedQuantity}, {
            onSuccess: () => setQuantity('1')
        })
    }

    return (
        <>
            <article className='product-detail' aria-labelledby='product-title'>
                <section className='product-gallery' aria-label='Product images'>
                    <div className='product-main-image'><ProductImage product={{...product, media: activeImage ? [activeImage] : []}} /></div>
                    {images.length > 1 ? <div className='product-thumbnails' aria-label='Choose a product image'>
                        {images.map((image, index) => <button key={image.id} type='button' aria-label={`View image ${index + 1} of ${product.name}`} aria-pressed={activeImage?.id === image.id} onClick={() => setSelectedImage(image.id)}><ProductImage product={{...product, media: [image]}} /></button>)}
                    </div> : !activeImage && <p className='product-image-note'>No product image is available yet.</p>}
                </section>

                <div className='product-purchase'>
                    <Link className='product-category' to={product.categoryName ? `/?${new URLSearchParams({category: product.categoryName})}#products` : '/#products'}>{product.categoryName ?? 'Everyday finds'}<ChevronRight size={14} aria-hidden='true' /></Link>
                    <h1 id='product-title'>{product.name}</h1>
                    <p className='product-seller'>Sold by <strong>{product.ownerName}</strong></p>
                    <p className='product-price'>{money(Number(product.price))}<span>USD · per item</span></p>
                    <div className={`product-availability${inStock ? '' : ' product-sold-out'}`}><span aria-hidden='true' /><strong>{inStock ? 'In stock' : 'Out of stock'}</strong>{inStock && <span>{product.units} available</span>}</div>
                    <p className='product-summary'>{inStock ? 'A little something for your everyday. Choose your quantity and make it yours.' : 'This find is currently unavailable. Explore the shop for something else you’ll love.'}</p>

                    <form className='product-buy-form' onSubmit={addToBag} aria-busy={add.isPending}>
                        {inStock && <div className='product-quantity-row'>
                            <div><label htmlFor='product-quantity'>Quantity</label><div className='product-quantity'>
                                <button type='button' aria-label='Decrease quantity' disabled={!canAdd || add.isPending || selectedQuantity <= 1} onClick={() => changeQuantity((selectedQuantity || 1) - 1)}><Minus size={16} aria-hidden='true' /></button>
                                <input id='product-quantity' name='quantity' type='number' inputMode='numeric' min={1} max={Math.max(1, remaining)} step={1} required value={quantity} disabled={!canAdd || add.isPending} onChange={event => {setQuantity(event.target.value); add.reset()}} />
                                <button type='button' aria-label='Increase quantity' disabled={!canAdd || add.isPending || selectedQuantity >= remaining} onClick={() => changeQuantity((selectedQuantity || 0) + 1)}><Plus size={16} aria-hidden='true' /></button>
                            </div></div>
                            {validQuantity && <p className='product-line-total'>Item total<strong>{money(Number(product.price) * selectedQuantity)}</strong></p>}
                        </div>}
                        {inBag > 0 && <p className='product-bag-note'>{inBag} already in your bag.{remaining === 0 ? ' You have all the available stock.' : ` You can add up to ${remaining} more.`}</p>}
                        <button type='submit' className='shop-button product-add-button' disabled={!canAdd || !validQuantity || add.isPending}>{add.isPending ? <LoaderCircle className='product-spinner' size={19} aria-hidden='true' /> : <ShoppingBag size={19} aria-hidden='true' />}{!inStock ? 'Out of stock' : remaining === 0 ? 'All available items are in your bag' : add.isPending ? 'Adding to your bag…' : 'Add to bag'}</button>
                        {!user && inStock && <p className='product-signin-note'>Sign in when you’re ready to save this find to your bag.</p>}
                        {add.isError && <p className='shop-error' role='alert'>{add.error instanceof TypeError ? 'We couldn’t connect to your bag. Please try again.' : add.error.message}</p>}
                        {add.isSuccess && <div className='shop-notice product-added' role='status'><Check size={18} aria-hidden='true' /><span>{add.variables.quantity} {add.variables.quantity === 1 ? 'item' : 'items'} added to your bag.</span><button type='button' onClick={onViewBag}>View bag</button><button type='button' aria-label='Dismiss notification' onClick={() => add.reset()}><X size={16} aria-hidden='true' /></button></div>}
                    </form>
                    <p className='product-account-note'><ShieldCheck size={19} aria-hidden='true' /><span>Your finds, kept together.<br /><strong>Your bag is saved to your account.</strong></span></p>
                </div>
            </article>

            <section className='product-description' aria-labelledby='product-description-title'><h2 id='product-description-title'>A closer look</h2><div><p>{product.description?.trim() || 'The seller hasn’t added a description for this product yet.'}</p><dl><div><dt>Category</dt><dd>{product.categoryName ?? 'Uncategorized'}</dd></div><div><dt>Sold by</dt><dd>{product.ownerName}</dd></div><div><dt>Availability</dt><dd>{inStock ? `${product.units} in stock` : 'Out of stock'}</dd></div></dl></div></section>
        </>
    )
}

export default function ProductPage(){
    const {id} = useParams<{id: string}>()
    const [params, setParams] = useSearchParams()
    const productQuery = useGetProduct(id)
    const product = productQuery.data?.product
    const user = useAuthStore(state => state.user)
    const notFound = productQuery.error instanceof ApiError && [400, 404].includes(productQuery.error.status)

    useEffect(() => {
        const previousTitle = document.title
        document.title = `${product?.name ?? 'Product'} | Red Packet`
        return () => { document.title = previousTitle }
    }, [product?.name])

    function updateDialogs(values: Record<string, string | null>){
        setParams(previous => {
            const next = new URLSearchParams(previous)
            for(const [key, value] of Object.entries(values)){
                if(value) next.set(key, value)
                else next.delete(key)
            }
            return next
        }, {preventScrollReset: true})
    }

    return (
        <div className='e storefront product-page'>
            <a className='shop-skip-link' href='#product-content'>Skip to product</a>
            <Navigation />
            <nav className='shop-department-nav' aria-label='Store departments'><div className='shop-container'><Link to='/#collections'><LayoutGrid size={16} aria-hidden='true' /> Shop by interest</Link><Link to='/#products'>Latest arrivals</Link><Link to='/?q=headphones#products'>Electronics</Link><Link to='/?q=home#products'>Home & living</Link><Link to='/?q=shoes#products'>Style essentials</Link></div></nav>
            <main id='product-content' className='shop-container product-main'>
                <nav className='product-breadcrumb' aria-label='Breadcrumb'><Link to='/#products'><ArrowLeft size={15} aria-hidden='true' /> All products</Link>{product && <><ChevronRight size={13} aria-hidden='true' /><span aria-current='page'>{product.name}</span></>}</nav>

                {productQuery.isPending ? <div className='product-loading' role='status'><LoaderCircle className='product-spinner' size={28} aria-hidden='true' /><p>Finding your next favorite…</p></div>
                : productQuery.isError || !product ? <section className='shop-state product-error' aria-labelledby='product-error-title'><Package size={46} strokeWidth={1.2} aria-hidden='true' /><h1 id='product-error-title'>{notFound || !productQuery.isError ? 'This find is no longer here.' : 'We couldn’t load this product.'}</h1><p>{notFound || !productQuery.isError ? 'The link may be incorrect, or the product may have been removed. There’s more to discover in the shop.' : 'Check your connection and try again in a moment.'}</p><div>{!notFound && productQuery.isError && <button className='shop-button shop-button-dark' onClick={() => void productQuery.refetch()}><RefreshCw size={16} aria-hidden='true' /> Try again</button>}<Link className='shop-button product-browse-button' to='/#products'>Explore the shop</Link></div></section>
                : <ProductDetails key={`${product.productId}:${user?.userId ?? 'guest'}`} product={product} onSignIn={() => updateDialogs({account: 'signin'})} onViewBag={() => updateDialogs({cart: 'open'})} />}

                <div className='shop-service-row'><div><LayoutGrid aria-hidden='true' /><span><strong>A little of everything</strong><span>Explore products for your everyday.</span></span></div><div><ShieldCheck aria-hidden='true' /><span><strong>Your own shopping space</strong><span>Keep your bag saved to your account.</span></span></div><div><Package aria-hidden='true' /><span><strong>Know what you’re getting</strong><span>Clear prices and stock availability.</span></span></div></div>
            </main>
            <footer className='shop-footer'><div className='shop-container'><Link className='shop-footer-brand' to='/'>RED<span>·</span>PACKET</Link><p>A world of good finds.</p><span>© {new Date().getFullYear()} Red Packet</span><Link to='/#products'>Keep exploring</Link></div></footer>
            {params.get('account') === 'signin' && !user && <AccountDialog onClose={() => updateDialogs({account: null})} />}
            {params.get('cart') === 'open' && <CartDrawer onClose={() => updateDialogs({cart: null})} onSignIn={() => updateDialogs({cart: null, account: 'signin'})} />}
            <ScrollRestoration />
        </div>
    )
}
