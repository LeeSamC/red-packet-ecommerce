import {createBrowserRouter} from 'react-router-dom'
import PublicRoute from '../components/PublicRoute'
import ProtectedRoute from '../components/ProtectedRouter'
import Dashboard from '../pages/Dashboard'
import Login from '../modules/auth/pages/login'
import Register from '../modules/auth/pages/register'
import ProductPage from '../modules/product/pages/ProductPage'
import CartPage from '../modules/cart/pages/CartPage'

export const router = createBrowserRouter([
    {
        element: <PublicRoute />,
        children: [
            {path: '/', element: <Dashboard />},
            {path: '/login', element: <Login />},
            {path: '/register', element: <Register />},
            {path: '/products/:id', element: <ProductPage />},
        ]
    },
    {
        element: <ProtectedRoute />,
        children: [
            {path: '/cart', element: <CartPage />},
        ]
    }
])
