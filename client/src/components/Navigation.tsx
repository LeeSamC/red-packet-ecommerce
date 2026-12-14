import {useEffect, useLayoutEffect, useRef, type SyntheticEvent} from 'react'
import {Link, NavLink, useLocation, useNavigate, useSearchParams} from 'react-router-dom'
import {House, Menu, Package, Search, ShoppingBag, X} from 'lucide-react'
import { useAuthStore } from '../store/auth.store'
import { useGetCart } from '../modules/cart/hooks/useCart'
import { useLogoutUser } from '../modules/auth/hooks/useAuth'


export function SideBarLinks({onNavigate}: {onNavigate?: () => void}) {
    return (
        <nav className='e-links grid gap-1' aria-label='Main navigation'>
            <NavLink to="/" end onClick={onNavigate}>
                <House size={20} aria-hidden="true" />
                Home
            </NavLink>
            <NavLink to='/cart' onClick={onNavigate}>
                <ShoppingBag size={20} aria-hidden='true' />
                Your shopping bag
            </NavLink>
        </nav>
    )
}


function SiteSearch() {
    const navigate = useNavigate()
    const location = useLocation()
    const [params] = useSearchParams()
    const input = useRef<HTMLInputElement>(null)
    const term = location.pathname === '/' ? (params.get('q') ?? '').trim() : ''

    useLayoutEffect(() => {
        if(input.current) input.current.value = term
    }, [location.key, term])

    function handleSearch(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const query = String(data.get('q') ?? '').trim()
        navigate(query ? `/?${new URLSearchParams({q: query})}#products` : '/')
    }

    return (
        <form
            role='search'
            onSubmit={handleSearch}
            className='flex min-w-0 rounded-lg border border-(--control) bg-(--canvas)'
        >
            <input
                ref={input}
                name="q"
                type="search"
                maxLength={100}
                defaultValue={term}
                aria-label='Search'
                placeholder='Search Red Packet'
                className='min-w-0 flex-1 rounded-1-lg px-3 py-2.5'
            />

            <button
                type='submit'
                aria-label='Search'
                className='grid w-12 cursor-pointer place-items-center rounded-r-lg border-l border-(--control) bg-(--inset)'
            >
                <Search size={20} aria-hidden='true' />
            </button>
        </form>
    )
}

export default function Navigation() {
    const user = useAuthStore(state => state.user)
    const isInitialized = useAuthStore(state => state.isInitialized)
    const logout = useLogoutUser()
    const cart = useGetCart()
    const location = useLocation()
    const drawer = useRef<HTMLDialogElement>(null)
    const signingOut = logout.isPending
    const signOutError = logout.isError
    const itemCount = cart.data?.cart.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0

    useEffect(() => {
        const desktop = window.matchMedia('(min-width: 48rem)')

        function closeOnDesktop() {
            if(desktop.matches && drawer.current?.open) drawer.current.close()
        }

        desktop.addEventListener('change', closeOnDesktop)
        return () => desktop.removeEventListener('change', closeOnDesktop)
    }, [])

    return (
        <header className='e-header'>
            <div className='flex items-center gap-2'>
                <button type='button' className='shop-menu-button' aria-label='Open navigation' onClick={() => drawer.current?.showModal()}><Menu size={22} /></button>
                <Link to='/' className='shop-brand flex items-center gap-2 text-xl font-bold' aria-label='Red Packet home'>
                    <span className='shop-brand-mark'><Package size={23} strokeWidth={1.8} /></span><span>RED<span className='shop-brand-dot'>·</span>PACKET</span>
                </Link> 
            </div>

            <div className='e-search-area'>
                <SiteSearch />
            </div>

            <div className='flex items-center gap-3 justify-self-end'>
                {isInitialized && (user ? (
                    <>
                        <button
                            type='button'
                            aria-label='Your account'
                            popoverTarget='e-account'
                            className='size-11 cursor-pointer rounded-full bg-(--text) text-sm font-bold text-(--canvas)'
                        >
                            {(user.firstName.charAt(0) + user.lastName.charAt(0)).toUpperCase()}
                        </button>

                        <div key={location.key} id='e-account' popover='auto' className='e-account-menu'>
                            <p className='wrap-break-word font-semibold'>{user.firstName} {user.lastName}</p>
                            <p className='wrap-break-word text-sm text-(--muted)'>@{user.username}</p>
                            <Link
                                to='/cart'
                                className='mt-3 block rounded-md px-3 py-2 hover:bg-(--inset)'
                            >
                                Your shopping bag
                            </Link>

                            <button
                                type='button'
                                disabled={signingOut}
                                onClick={() => logout.mutate()}
                                className='mt-3 w-full cursor-pointer rounded-md px-3 py-2 text-left hover:bg-(--inset)'
                            >
                                {signingOut ? 'Signing Out...' : 'Sign out'}
                            </button>
                        </div>
                    </>
                ): (
                    <Link to='/login' className='shop-sign-in inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-bold'>
                        <span>Hello, welcome<br /><strong>Sign in / Register</strong></span>
                    </Link>
                ))}
                <Link to='/cart' className='shop-nav-bag' aria-current={location.pathname === '/cart' ? 'page' : undefined} aria-label={`Shopping bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}><span><ShoppingBag size={24} /><span className='shop-bag-count'>{itemCount > 99 ? '99+' : itemCount}</span></span><strong>Bag</strong></Link>
            </div>

            {signOutError && (
                <p role='alert' className='col-span-full text-sm text-red-200'>
                    Could not reach RED-PACKET to finish signing out
                </p>
            )}

            <dialog
                ref={drawer}
                id='shop-navigation-drawer'
                className='e-drawer'
                aria-labelledby='shop-navigation-title'
                onClick={event => {
                    if(event.target === event.currentTarget) event.currentTarget.close()
                }}
            >
                <div className='min-h-full p-4'>
                    <div className='mb-3 flex items-center justify-between'>
                        <h2 id='shop-navigation-title' className='e-title text-xl font-semibold'>
                            Menu
                        </h2>

                        <button
                            type='button'
                            aria-label='Close navigation'
                            onClick={() => drawer.current?.close()}
                            className='grid size-11 cursor-pointer place-items-center rounded-lg'
                        >
                            <X size={22} aria-hidden='true'/>
                        </button>
                    </div>

                    <SideBarLinks onNavigate={() => drawer.current?.close()}/>
                    <a href='/#collections' className='shop-mobile-link' onClick={() => drawer.current?.close()}>Shop by interest</a>
                    <a href='/#products' className='shop-mobile-link' onClick={() => drawer.current?.close()}>Latest arrivals</a>
                </div>

            </dialog>
        </header>
    )
}
