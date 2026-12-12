import {createBrowserRouter} from 'react-router-dom'
import PublicRoute from '../components/PublicRoute'
import Dashboard from '../pages/Dashboard'
import Login from '../modules/auth/pages/login'
import Register from '../modules/auth/pages/register'

export const router = createBrowserRouter([
    {
        element: <PublicRoute />,
        children: [
            {path: '/', element: <Dashboard />},
            {path: '/login', element: <Login />},
            {path: '/register', element: <Register />},
        ]
    }
])
