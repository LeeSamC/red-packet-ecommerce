import {Navigate, Outlet, useLocation} from 'react-router-dom'
import { useAuthStore } from '../store/auth.store'

export default function ProtectedRoute() {
    const location = useLocation()
    const user = useAuthStore(state => state.user)
    const isInitialized = useAuthStore(state => state.isInitialized)

    if(!isInitialized){
        return (
            <div className='flex min-h-screen items-center justify-center'>
                <p>
                    Loading...
                </p>
            </div>
        )
    }

    if(!user){
        return (
            <Navigate to='/login' replace state={{from: `${location.pathname}${location.search}${location.hash}`}} />
        )
    }

    return <Outlet/>
}
