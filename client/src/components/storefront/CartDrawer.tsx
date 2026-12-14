import {Minus, Plus, ShoppingBag, Trash2} from 'lucide-react'
import {Link} from 'react-router-dom'
import {useGetCart, useEditCartItem, useDeleteCartItem} from '../../modules/cart/hooks/useCart'
import {useAuthStore} from '../../store/auth.store'
import ShopDialog from './ShopDialog'

const price = (value: number) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(value)

export default function CartDrawer({onClose, onSignIn}: {onClose: () => void; onSignIn: () => void}){
    const user = useAuthStore(state => state.user)
    const cart = useGetCart()
    const edit = useEditCartItem()
    const remove = useDeleteCartItem()
    const items = cart.data?.cart.items ?? []
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
    const busy = edit.isPending || remove.isPending
    const mutationError = edit.error ?? remove.error

    return (
        <ShopDialog title='Your shopping bag' onClose={onClose} drawer>
            {!user ? <div className='shop-state'><ShoppingBag size={42} strokeWidth={1.3} /><h3>Good finds are waiting.</h3><p>Sign in to add items and keep your bag saved.</p><button className='shop-button shop-button-dark' onClick={onSignIn}>Sign in</button></div>
            : cart.isPending ? <p className='shop-dialog-intro' role='status'>Loading your bag…</p>
            : cart.isError ? <div className='shop-state'><h3>We couldn’t load your bag.</h3><p>Check your connection and try again.</p><button className='shop-button shop-button-dark' onClick={() => void cart.refetch()}>Try again</button></div>
            : items.length === 0 ? <div className='shop-state'><ShoppingBag size={42} strokeWidth={1.3} /><h3>A little room for something good.</h3><p>Your bag is empty. Explore the latest finds to get started.</p><button className='shop-button shop-button-dark' onClick={onClose}>Explore products</button></div>
            : <>
                <p className='shop-dialog-intro'>{itemCount} {itemCount === 1 ? 'item' : 'items'}, picked by you.</p>
                <ul className='shop-cart-items'>
                    {items.map(item => <li key={item.cartItemId}>
                        <div className='shop-cart-item-heading'><h3>{item.product.name}</h3><strong>{price(Number(item.product.price) * item.quantity)}</strong></div>
                        <p>{price(Number(item.product.price))} each</p>
                        <div className='shop-cart-controls'>
                            <div className='shop-quantity'>
                                <button aria-label={`Decrease quantity of ${item.product.name}`} disabled={busy || item.quantity <= 1} onClick={() => edit.mutate({cartItemId: item.cartItemId, quantity: item.quantity - 1})}><Minus size={14} /></button>
                                <span aria-label='Quantity'>{item.quantity}</span>
                                <button aria-label={`Increase quantity of ${item.product.name}`} disabled={busy || item.quantity >= item.product.units || item.product.status !== 'in_stock'} onClick={() => edit.mutate({cartItemId: item.cartItemId, quantity: item.quantity + 1})}><Plus size={14} /></button>
                            </div>
                            <button className='shop-text-button' disabled={busy} onClick={() => remove.mutate(item.cartItemId)}><Trash2 size={15} /> Remove</button>
                        </div>
                    </li>)}
                </ul>
                {mutationError && <p role='alert' className='shop-error'>{mutationError instanceof TypeError ? 'We could not update your bag. Please try again.' : mutationError.message}</p>}
                <div className='shop-cart-total'><span>Subtotal</span><strong>{price(items.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0))}</strong></div>
                <p className='shop-secure-note'>Your items are saved. Prices and availability may change.</p>
                <Link className='shop-button shop-button-dark shop-full-width' to='/cart'>View full bag</Link>
                <button className='shop-button shop-button-dark shop-full-width' onClick={onClose}>Continue shopping</button>
            </>}
        </ShopDialog>
    )
}
