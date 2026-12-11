import {createBrowserRouter} from 'react-router-dom'
import PublicRoute from '../components/PublicRoute'
import Dashboard from '../pages/Dashboard'

export const router = createBrowserRouter([
    {
        element: <PublicRoute />,
        children: [
            {path: '/', element: <Dashboard />},
        ]
    }
])
