import {useEffect, useState} from 'react'
import {Link, ScrollRestoration} from 'react-router-dom'
import {ArrowLeft, ArrowRight, Check, LayoutGrid, LoaderCircle, LockKeyhole, Minus, Package, PackageOpen, Plus, RefreshCw, ShieldCheck, ShoppingBag, Trash2, X} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import ProductImage from '../../../components/storefront/ProductImage'
import {useAuthStore} from '../../../store/auth.store'
import {useGetProduct} from '../../product/hooks/useProduct'
import {useDeleteCartItem, useEditCartItem, useGetCart} from '../hooks/useCart'
import type {CartItem} from '../cart.api'
import '../../../pages/Dashboard.css'
import './CartPage.css'

const money = (amount: number) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(amount)
const lineTotal = (item: CartItem) => Math.round(Number(item.product.price) * 100) * item.quantity / 100

function CartItemRow({item, busy, updating, removing, onUpdate, onRemove}: {
    item: CartItem
    busy: boolean
    updating: boolean
    removing: boolean
    onUpdate: (quantity: number) => void
    onRemove: () => void
}){
    const details = useGetProduct(item.product.productId)
    const product = item.product
    const inStock = product.status === 'in_stock' && product.units > 0
    const overStock = inStock && item.quantity > product.units
    const href = `/products/${encodeURIComponent(product.productId)}`

    return (
        <li className='bag-item' aria-busy={updating || removing}>
            <Link className='bag-item-image' to={href} aria-label={`View ${product.name}`}>{details.data?.product ? <ProductImage product={details.data.product} /> : <div className='bag-image-placeholder'><PackageOpen size={38} strokeWidth={1.2} aria-hidden='true' /></div>}</Link>
            <div className='bag-item-copy'>
                {details.data?.product.categoryName && <p className='bag-item-category'>{details.data.product.categoryName}</p>}
                <h2><Link to={href}>{product.name}</Link></h2>
                <p className='bag-unit-price'>{money(Number(product.price))} each</p>
                <p className={`bag-stock${inStock && !overStock ? '' : ' bag-stock-warning'}`}><span aria-hidden='true' />{!inStock ? 'Currently out of stock' : overStock ? `Only ${product.units} available. Please reduce your quantity.` : 'In stock'}</p>
                <div className='bag-item-actions'>
                    <div className='bag-quantity' role='group' aria-label={`Quantity of ${product.name}`}>
                        <button type='button' aria-label={`Decrease quantity of ${product.name}`} disabled={busy || !inStock || item.quantity <= 1} onClick={() => onUpdate(Math.min(item.quantity - 1, product.units))}><Minus size={15} aria-hidden='true' /></button>
                        <span aria-label={`Quantity: ${item.quantity}`}>{item.quantity}</span>
                        <button type='button' aria-label={`Increase quantity of ${product.name}`} disabled={busy || !inStock || item.quantity >= product.units} onClick={() => onUpdate(item.quantity + 1)}><Plus size={15} aria-hidden='true' /></button>
                    </div>
                    <button type='button' className='bag-remove' disabled={busy} aria-label={`Remove ${product.name} from bag`} onClick={onRemove}>{removing ? <LoaderCircle className='bag-spinner' size={15} aria-hidden='true' /> : <Trash2 size={15} aria-hidden='true' />}{removing ? 'Removing…' : 'Remove'}</button>
                    {updating && <span className='bag-updating'><LoaderCircle className='bag-spinner' size={14} aria-hidden='true' /> Updating…</span>}
                </div>
                {!inStock && <p className='bag-stock-help'>This item is still in your bag. Remove it or check back for availability.</p>}
            </div>
            <strong className='bag-line-total'>{money(lineTotal(item))}<span>Item total</span></strong>
        </li>
    )
}

function CartContents(){
    const cart = useGetCart()
    const edit = useEditCartItem()
    const remove = useDeleteCartItem()
    const [notice, setNotice] = useState('')
    const items = cart.data?.cart.items ?? []
    const itemCount = items.reduce((total, item) => total + item.quantity, 0)
    const subtotal = items.reduce((total, item) => total + Math.round(Number(item.product.price) * 100) * item.quantity, 0) / 100
    const busy = edit.isPending || remove.isPending
    const controlsDisabled = busy || cart.isFetching
    const mutationError = edit.error ?? remove.error
    const stockIssues = items.some(item => item.product.status !== 'in_stock' || item.quantity > item.product.units)

    function updateQuantity(item: CartItem, quantity: number){
        if(controlsDisabled || !Number.isInteger(quantity) || quantity < 1 || quantity > item.product.units || item.product.status !== 'in_stock') return
        setNotice('')
        edit.reset()
        remove.reset()
        edit.mutate({cartItemId: item.cartItemId, quantity}, {
            onSuccess: () => setNotice(`Quantity updated for ${item.product.name}.`)
        })
    }

    function removeItem(item: CartItem){
        if(controlsDisabled) return
        setNotice('')
        edit.reset()
        remove.reset()
        remove.mutate(item.cartItemId, {
            onSuccess: () => setNotice(`${item.product.name} was removed from your bag.`)
        })
    }

    if(cart.isPending){
        return <div className='bag-state bag-loading' role='status'><LoaderCircle className='bag-spinner' size={30} aria-hidden='true' /><p>Gathering your good finds…</p></div>
    }

    if(cart.isError){
        return <section className='shop-state bag-state' aria-labelledby='bag-error-title'><Package size={44} strokeWidth={1.2} aria-hidden='true' /><h2 id='bag-error-title'>We couldn’t load your bag.</h2><p>Check your connection and try again. Your saved finds will be here when we reconnect.</p><button type='button' className='shop-button shop-button-dark' disabled={cart.isFetching} onClick={() => void cart.refetch()}><RefreshCw size={16} aria-hidden='true' />{cart.isFetching ? 'Trying again…' : 'Try again'}</button></section>
    }

    return (
        <>
            {notice && <div className='shop-notice bag-notice' role='status'><Check size={18} aria-hidden='true' /><span>{notice}</span><button type='button' aria-label='Dismiss notification' onClick={() => setNotice('')}><X size={16} aria-hidden='true' /></button></div>}
            {mutationError && <p role='alert' className='shop-error bag-mutation-error'>{mutationError instanceof TypeError ? 'We couldn’t connect to your bag. Please try again.' : mutationError.message}</p>}

            {items.length === 0 ? <section className='shop-state bag-state bag-empty' aria-labelledby='bag-empty-title'><span className='bag-state-icon'><ShoppingBag size={36} strokeWidth={1.3} aria-hidden='true' /></span><h2 id='bag-empty-title'>A little room for something good.</h2><p>Your bag is empty. Find an everyday favorite and make yourself at home.</p><Link className='shop-button bag-primary-button' to='/#products'>Explore the shop<ArrowRight size={17} aria-hidden='true' /></Link></section>
            : <div className='bag-layout'>
                <section className='bag-items-panel' aria-labelledby='bag-items-title'>
                    <div className='bag-items-heading'><h2 id='bag-items-title'>Your finds</h2><p>{itemCount} {itemCount === 1 ? 'item' : 'items'} in your bag</p></div>
                    <ul className='bag-items' aria-busy={busy}>
                        {items.map(item => <CartItemRow key={item.cartItemId} item={item} busy={controlsDisabled} updating={edit.isPending && edit.variables?.cartItemId === item.cartItemId} removing={remove.isPending && remove.variables === item.cartItemId} onUpdate={quantity => updateQuantity(item, quantity)} onRemove={() => removeItem(item)} />)}
                    </ul>
                    <div className='bag-saved-note'><LockKeyhole size={15} aria-hidden='true' /> Your bag is saved to your account. Come back whenever you’re ready.</div>
                </section>

                <aside className='bag-summary' aria-labelledby='bag-summary-title' aria-busy={busy}>
                    <div className='bag-summary-heading'><ShoppingBag size={23} strokeWidth={1.5} aria-hidden='true' /><h2 id='bag-summary-title'>Bag summary</h2></div>
                    <dl className='bag-summary-lines'><div><dt>Items ({itemCount})</dt><dd>{money(subtotal)}</dd></div><div className='bag-subtotal'><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div></dl>
                    <p className='bag-currency-note'>All prices are in USD.</p>
                    {stockIssues && <p className='bag-availability-note'>Some quantities or items are no longer available. Update your bag to match the current stock.</p>}
                    <Link className='shop-button bag-primary-button' to='/#products'>Continue shopping<ArrowRight size={17} aria-hidden='true' /></Link>
                    <p className='bag-summary-note'>Prices and availability may change. Review your finds before placing an order.</p>
                    <div className='bag-summary-footer'><ShieldCheck size={21} aria-hidden='true' /><span>Your finds, kept together.<strong>A shopping space of your own.</strong></span></div>
                </aside>
            </div>}
        </>
    )
}

export default function CartPage(){
    const user = useAuthStore(state => state.user)

    useEffect(() => {
        const previousTitle = document.title
        document.title = 'Your shopping bag | Red Packet'
        return () => { document.title = previousTitle }
    }, [])

    return (
        <div className='e storefront cart-page'>
            <a className='shop-skip-link' href='#bag-content'>Skip to shopping bag</a>
            <Navigation />
            <nav className='shop-department-nav' aria-label='Store departments'><div className='shop-container'><Link to='/#collections'><LayoutGrid size={16} aria-hidden='true' /> Shop by interest</Link><Link to='/#products'>Latest arrivals</Link><Link to='/?q=headphones#products'>Electronics</Link><Link to='/?q=home#products'>Home & living</Link><Link to='/?q=shoes#products'>Style essentials</Link></div></nav>
            <main id='bag-content' className='shop-container bag-main'>
                <Link className='bag-back' to='/#products'><ArrowLeft size={15} aria-hidden='true' /> Back to shopping</Link>
                <div className='bag-page-heading'><div><h1>Your shopping bag.</h1><p>{user ? `Good picks, ${user.firstName}.` : 'A place for your next everyday favorites.'} <span>Keep the things you love together.</span></p></div><span className='bag-heading-note'><ShoppingBag size={18} aria-hidden='true' /> Picked by you. Saved for you.</span></div>

                <CartContents key={user?.userId} />

                <div className='shop-service-row'><div><LayoutGrid aria-hidden='true' /><span><strong>A little of everything</strong><span>Explore products for your everyday.</span></span></div><div><ShieldCheck aria-hidden='true' /><span><strong>Your own shopping space</strong><span>Keep your bag saved to your account.</span></span></div><div><Package aria-hidden='true' /><span><strong>Know what you’re getting</strong><span>Clear prices and stock availability.</span></span></div></div>
            </main>
            <footer className='shop-footer'><div className='shop-container'><Link className='shop-footer-brand' to='/'>RED<span>·</span>PACKET</Link><p>A world of good finds.</p><span>© {new Date().getFullYear()} Red Packet</span><Link to='/#products'>Keep exploring</Link></div></footer>
            <ScrollRestoration />
        </div>
    )
}
