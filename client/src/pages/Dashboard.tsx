import {useState} from 'react'
import {ScrollRestoration, useSearchParams} from 'react-router-dom'
import {ArrowDown, ArrowRight, Check, ChevronLeft, ChevronRight, Headphones, LayoutGrid, Package, RefreshCw, SearchX, ShieldCheck, ShoppingBag, Sparkles, X} from 'lucide-react'
import Navigation from '../components/Navigation'
import AccountDialog from '../components/storefront/AccountDialog'
import CartDrawer from '../components/storefront/CartDrawer'
import ProductImage from '../components/storefront/ProductImage'
import ShopDialog from '../components/storefront/ShopDialog'
import {useGetAllProducts} from '../modules/product/hooks/useProduct'
import {useAddToCart} from '../modules/cart/hooks/useCart'
import type {Product} from '../modules/product/product.api'
import {ApiError} from '../libs/api'
import {useAuthStore} from '../store/auth.store'
import './Dashboard.css'

const collections = [
    {name: 'Turn up your everyday', category: 'Audio & electronics', query: 'headphones', image: 'photo-1546435770-a3e426bf472b', alt: 'Black over-ear headphones', className: 'shop-collection-audio'},
    {name: 'Make yourself at home', category: 'Home & living', query: 'home', image: 'photo-1494438639946-1ebd1d20bf85', alt: 'A black reading lamp against a pale green wall', className: 'shop-collection-home'},
    {name: 'Find your next favorite', category: 'Shoes & style', query: 'shoes', image: 'photo-1542291026-7eec264c27ff', alt: 'A red everyday sneaker', className: 'shop-collection-style'},
    {name: 'Ready for wherever', category: 'Bags & essentials', query: 'bag', image: 'photo-1553062407-98eeb64c6a62', alt: 'An everyday backpack', className: 'shop-collection-bags'},
]

const money = (value: string) => new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(Number(value))

export default function Dashboard(){
    const [params, setParams] = useSearchParams()
    const [selected, setSelected] = useState<Product | null>(null)
    const [notice, setNotice] = useState('')
    const user = useAuthStore(state => state.user)
    const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
    const query = (params.get('q') ?? '').trim()
    const category = params.get('category') ?? ''
    const sort = params.get('sort') ?? 'newest'
    const inStock = params.get('stock') === 'available'
    const productsQuery = useGetAllProducts(page, 24)
    const add = useAddToCart()
    const products = productsQuery.data?.products ?? []
    const categories = [...new Set(products.map(product => product.categoryName).filter((name): name is string => Boolean(name)))].sort()
    const emptyPage = productsQuery.error instanceof ApiError && productsQuery.error.status === 404
    const filtered = products.filter(product => {
        const text = `${product.name} ${product.description ?? ''} ${product.categoryName ?? ''}`.toLowerCase()
        return (!query || text.includes(query.toLowerCase())) && (!category || product.categoryName === category) && (!inStock || product.status === 'in_stock')
    }).sort((a, b) => sort === 'price-low' ? Number(a.price) - Number(b.price) : sort === 'price-high' ? Number(b.price) - Number(a.price) : Date.parse(b.createdAt) - Date.parse(a.createdAt))

    function updateParams(values: Record<string, string | null>){
        setParams(previous => {
            const next = new URLSearchParams(previous)
            for(const [key, value] of Object.entries(values)){
                if(value) next.set(key, value)
                else next.delete(key)
            }
            return next
        }, {preventScrollReset: true})
    }

    function browse(query: string){
        updateParams({q: query || null, page: null, category: null})
        document.getElementById('products')?.scrollIntoView({behavior: 'instant'})
    }

    function addToBag(product: Product){
        setNotice('')
        add.reset()
        if(!user){
            setSelected(null)
            updateParams({account: 'signin'})
            return
        }
        add.mutate({productId: product.productId, quantity: 1}, {
            onSuccess: () => setNotice(`${product.name} was added to your bag.`)
        })
    }

    return (
        <div className='e storefront'>
            <a className='shop-skip-link' href='#products'>Skip to products</a>
            <Navigation />
            <nav className='shop-department-nav' aria-label='Store departments'>
                <div className='shop-container'>
                    <a href='#collections'><LayoutGrid size={16} /> Shop by interest</a>
                    <a href='#products'>Latest arrivals</a>
                    <button onClick={() => browse('headphones')}>Electronics</button>
                    <button onClick={() => browse('home')}>Home & living</button>
                    <button onClick={() => browse('shoes')}>Style essentials</button>
                    <span className='shop-nav-note'><Sparkles size={14} /> A little something for every day</span>
                </div>
            </nav>

            <main className='shop-container shop-main'>
                <div className='shop-welcome'><p>{user ? `Good to see you, ${user.firstName}.` : 'Welcome to Red Packet.'} <span>Find something you’ll love.</span></p><span><Package size={15} /> Fresh finds, all in one place</span></div>

                <section className='shop-hero' aria-labelledby='hero-title'>
                    <img className='shop-hero-image' src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85' alt='Black over-ear headphones on a golden background' fetchPriority='high' />
                    <div className='shop-hero-copy'>
                        <p className='shop-hero-label'><span /> Small upgrades. Everyday joy.</p>
                        <h1 id='hero-title'>Good finds.<br />Great everyday.</h1>
                        <p>From your morning playlist to your favorite corner of home. Find the little things that make life better.</p>
                        <button className='shop-button shop-button-dark' onClick={() => browse('')}>Explore the latest <ArrowRight size={17} /></button>
                    </div>
                    <div className='shop-hero-caption'><Headphones size={20} /><span>A fresh take on your<br /><strong>everyday essentials</strong></span></div>
                    <span className='shop-hero-index'>The everyday edit</span>
                </section>

                <section id='collections' className='shop-collections' aria-labelledby='collections-title'>
                    <div className='shop-section-heading'><h2 id='collections-title'>A good place to start</h2><a href='#products'>Explore all products <ChevronRight size={16} /></a></div>
                    <div className='shop-collection-grid'>
                        {collections.map(collection => <button key={collection.name} className={`shop-collection ${collection.className}`} onClick={() => browse(collection.query)}>
                            <div className='shop-collection-copy'><span>{collection.category}</span><h3>{collection.name}</h3></div>
                            <img src={`https://images.unsplash.com/${collection.image}?auto=format&fit=crop&w=500&q=80`} alt={collection.alt} loading='lazy' />
                            <span className='shop-collection-link'>Take a look <ArrowRight size={16} /></span>
                        </button>)}
                    </div>
                </section>

                <section id='products' className='shop-catalog' aria-labelledby='products-title'>
                    <div className='shop-section-heading shop-catalog-heading'>
                        <div><p className='shop-section-kicker'>Something for you</p><h2 id='products-title'>{query ? `Results for “${query}”` : 'Meet your next everyday favorite'}</h2></div>
                        <span className='shop-product-count'>{productsQuery.isPending ? 'Finding the good stuff…' : `${filtered.length} ${filtered.length === 1 ? 'find' : 'finds'} on this page`}</span>
                    </div>
                    <div className='shop-toolbar'>
                        <div className='shop-filter-group'>
                            <label className='shop-select-label'><span className='shop-sr-only'>Category</span><select aria-label='Filter by category' value={category} onChange={event => updateParams({category: event.target.value || null})}><option value=''>All categories</option>{category && !categories.includes(category) && <option value={category}>{category}</option>}{categories.map(name => <option key={name} value={name}>{name}</option>)}</select></label>
                            <label className='shop-stock-filter'><input type='checkbox' checked={inStock} onChange={event => updateParams({stock: event.target.checked ? 'available' : null})} /> In stock only</label>
                            {(query || category || inStock) && <button className='shop-clear-filter' onClick={() => updateParams({q: null, category: null, stock: null})}>Clear filters <X size={14} /></button>}
                        </div>
                        <label className='shop-sort'>Sort by <select value={sort} onChange={event => updateParams({sort: event.target.value})}><option value='newest'>Newest arrivals</option><option value='price-low'>Price: low to high</option><option value='price-high'>Price: high to low</option></select></label>
                    </div>
                    {(query || category || inStock) && <p className='shop-filter-note'>Filters apply to the products on this page. Browse another page to discover more.</p>}
                    {notice && <div role='status' className='shop-notice'><Check size={18} /><span>{notice}</span><button onClick={() => updateParams({cart: 'open'})}>View bag</button><button aria-label='Dismiss notification' onClick={() => setNotice('')}><X size={16} /></button></div>}
                    {add.isError && <p role='alert' className='shop-error'>{add.error instanceof TypeError ? 'We could not connect to your bag. Please try again.' : add.error.message}</p>}

                    {productsQuery.isPending ? <div className='shop-product-grid' role='status' aria-label='Loading products'>{Array.from({length: 8}, (_, index) => <div className='shop-skeleton' key={index}><div /><span /><span /></div>)}</div>
                    : productsQuery.isError && !emptyPage ? <div className='shop-state shop-catalog-state'><Package size={44} strokeWidth={1.2} /><h3>The shelves are taking a moment.</h3><p>We couldn’t load the products. Please try again in a moment.</p><button className='shop-button shop-button-dark' onClick={() => void productsQuery.refetch()}><RefreshCw size={16} /> Try again</button></div>
                    : filtered.length === 0 ? <div className='shop-state shop-catalog-state'><SearchX size={44} strokeWidth={1.2} /><h3>{products.length ? 'Let’s try another find.' : 'Good things are on their way.'}</h3><p>{products.length ? 'Try a different search or clear your filters to see more.' : 'There are no products on this page yet. Check back soon for new arrivals.'}</p>{(query || category || inStock) && <button className='shop-button shop-button-dark' onClick={() => updateParams({q: null, category: null, stock: null})}>Show all products</button>}</div>
                    : <div className={`shop-product-grid${productsQuery.isPlaceholderData ? ' shop-refreshing' : ''}`} aria-busy={productsQuery.isFetching}>
                        {filtered.map(product => <article className='shop-product-card' key={product.productId}>
                            <button className='shop-product-preview' onClick={() => {add.reset(); setSelected(product)}} aria-label={`View ${product.name}`}><ProductImage product={product} /><span className={`shop-stock-badge${product.status === 'out_of_stock' ? ' shop-unavailable' : ''}`}>{product.status === 'in_stock' ? 'In stock' : 'Out of stock'}</span></button>
                            <div className='shop-product-copy'><p className='shop-product-category'>{product.categoryName ?? 'Everyday finds'}</p><h3><button onClick={() => {add.reset(); setSelected(product)}}>{product.name}</button></h3><p className='shop-product-seller'>Sold by {product.ownerName}</p><div className='shop-product-bottom'><strong>{money(product.price)}</strong><button className='shop-add-button' disabled={add.isPending || productsQuery.isPlaceholderData || product.status !== 'in_stock' || product.units < 1} onClick={() => addToBag(product)} aria-label={`Add ${product.name} to bag`}><ShoppingBag size={17} /><span>{add.isPending && add.variables?.productId === product.productId ? 'Adding…' : 'Add'}</span></button></div></div>
                        </article>)}
                    </div>}
                    <div className='shop-pagination'><button disabled={page === 1 || productsQuery.isFetching} onClick={() => {updateParams({page: String(page - 1)}); document.getElementById('products')?.scrollIntoView()}}><ChevronLeft size={16} /> Previous</button><span>Page {page}</span><button disabled={productsQuery.isFetching || productsQuery.isError || products.length < 24} onClick={() => {updateParams({page: String(page + 1)}); document.getElementById('products')?.scrollIntoView()}}>Next <ChevronRight size={16} /></button></div>
                </section>

                <section className='shop-bottom-banner'><div><ShoppingBag size={33} strokeWidth={1.3} /><div><h2>Your next good find is waiting.</h2><p>New arrivals. Everyday essentials. A little more you.</p></div></div><a href='#products'>Keep exploring <ArrowDown size={17} /></a></section>
                <div className='shop-service-row'><div><LayoutGrid /><span><strong>A little of everything</strong><span>Explore products for your everyday.</span></span></div><div><ShieldCheck /><span><strong>Your own shopping space</strong><span>Keep your bag saved to your account.</span></span></div><div><Package /><span><strong>Know what you’re getting</strong><span>Clear prices and stock availability.</span></span></div></div>
            </main>

            <footer className='shop-footer'><div className='shop-container'><a className='shop-footer-brand' href='#'>RED<span>·</span>PACKET</a><p>A world of good finds.</p><span>© {new Date().getFullYear()} Red Packet</span><a href='#'>Back to top ↑</a></div></footer>

            {params.get('account') === 'signin' && !user && <AccountDialog onClose={() => updateParams({account: null})} />}
            {params.get('cart') === 'open' && <CartDrawer onClose={() => updateParams({cart: null})} onSignIn={() => updateParams({cart: null, account: 'signin'})} />}
            {selected && <ShopDialog title={selected.name} onClose={() => setSelected(null)}>
                <div className='shop-detail'><ProductImage product={selected} /><p className='shop-product-category'>{selected.categoryName ?? 'Everyday finds'}</p><strong className='shop-detail-price'>{money(selected.price)}</strong><p>{selected.description || 'No description has been provided for this product.'}</p><p className='shop-product-seller'>Sold by {selected.ownerName}</p><p>{selected.status === 'in_stock' ? `${selected.units} available` : 'Currently out of stock'}</p>{add.isError && <p className='shop-error' role='alert'>{add.error instanceof TypeError ? 'We could not update your bag. Please try again.' : add.error.message}</p>}{add.isSuccess && <p className='shop-notice' role='status'><Check size={17} /> Added to your bag.</p>}<button className='shop-button shop-button-dark shop-full-width' disabled={add.isPending || selected.status !== 'in_stock' || selected.units < 1} onClick={() => addToBag(selected)}><ShoppingBag size={18} />{add.isPending ? 'Adding…' : 'Add to bag'}</button></div>
            </ShopDialog>}
            <ScrollRestoration />
        </div>
    )
}
