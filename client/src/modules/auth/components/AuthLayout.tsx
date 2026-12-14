import {useEffect, type ReactNode} from 'react'
import {ArrowLeft, Headphones, LayoutGrid, LockKeyhole, Package, ShoppingBag} from 'lucide-react'
import {Link, Navigate, ScrollRestoration, useLocation} from 'react-router-dom'
import Navigation from '../../../components/Navigation'
import {useAuthStore} from '../../../store/auth.store'
import {getAuthRedirect} from '../auth.redirect'
import '../../../pages/Dashboard.css'
import '../pages/auth.css'

export default function AuthLayout({mode, children}: {mode: 'login' | 'register'; children: ReactNode}){
    const user = useAuthStore(state => state.user)
    const location = useLocation()
    const redirectTo = getAuthRedirect(location.state)
    const registering = mode === 'register'

    useEffect(() => {
        const previousTitle = document.title
        document.title = `${registering ? 'Create an account' : 'Sign in'} | Red Packet`
        return () => { document.title = previousTitle }
    }, [registering])

    if(user) return <Navigate to={redirectTo} replace />

    return (
        <div className='e storefront auth-page'>
            <a className='shop-skip-link' href='#auth-form'>Skip to {registering ? 'registration' : 'sign in'}</a>
            <Navigation />
            <main className='shop-container auth-main'>
                <Link className='auth-back' to='/'><ArrowLeft size={16} aria-hidden='true' /> Back to shopping</Link>
                <div className='auth-card'>
                    <aside className='auth-story' aria-label='Your Red Packet account'>
                        <div className='auth-story-copy'>
                            <p className='shop-hero-label'><span /> Small upgrades. Everyday joy.</p>
                            <h2>{registering ? <>Your everyday.<br />A little better.</> : <>Good finds.<br />Welcome back.</>}</h2>
                            <p>{registering ? 'Make room for the things you love. Your next everyday favorite starts here.' : 'From your morning playlist to your favorite corner of home. Pick up right where you left off.'}</p>
                        </div>
                        <img className='auth-story-image' src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85' alt='Black over-ear headphones on a golden background' />
                        <div className='auth-story-caption'><Headphones size={24} strokeWidth={1.5} aria-hidden='true' /><span>A fresh take on your<br /><strong>everyday essentials</strong></span></div>
                    </aside>
                    <section id='auth-form' className='auth-form-panel' aria-labelledby='auth-title'>
                        <div className='auth-form-heading'>
                            <span className='auth-form-icon'><ShoppingBag size={24} strokeWidth={1.5} aria-hidden='true' /></span>
                            <h1 id='auth-title'>{registering ? 'Make yourself at home.' : 'Welcome back.'}</h1>
                            <p>{registering ? 'Create your Red Packet account and find something you’ll love.' : 'Sign in to your account. Your next good find is waiting.'}</p>
                        </div>
                        {children}
                        <p className='auth-switch'>{registering ? 'Already have an account?' : 'New to Red Packet?'} <Link to={registering ? '/login' : '/register'} state={{from: redirectTo}}>{registering ? 'Sign in' : 'Create an account'}</Link></p>
                        <p className='auth-session-note'><LockKeyhole size={14} aria-hidden='true' /> Your shopping bag stays with your account.</p>
                    </section>
                </div>
                <div className='shop-service-row auth-services'>
                    <div><LayoutGrid aria-hidden='true' /><span><strong>A little of everything</strong><span>Discover something for your everyday.</span></span></div>
                    <div><ShoppingBag aria-hidden='true' /><span><strong>A bag of your own</strong><span>Keep your finds saved to your account.</span></span></div>
                    <div><Package aria-hidden='true' /><span><strong>Back to the good stuff</strong><span>Sign in once and keep exploring.</span></span></div>
                </div>
            </main>
            <footer className='shop-footer'><div className='shop-container'><Link className='shop-footer-brand' to='/'>RED<span>·</span>PACKET</Link><p>A world of good finds.</p><span>© {new Date().getFullYear()} Red Packet</span><Link to='/'>Explore the shop</Link></div></footer>
            <ScrollRestoration />
        </div>
    )
}
