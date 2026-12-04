import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'

import authRoutes from './modules/auth/auth.routes'
import productRoutes from './modules/products/products.route'
import cartRoutes from './modules/cart/cart.route'
import orderRoutes from './modules/orders/order.routes'


const app = express()

app.use(
    cors({
        origin: process.env.CLIENT_URL,
        credentials: true
    })
)

app.use(express.json())

const cookieSecret = process.env.COOKIE_SECRET

if(!cookieSecret){
    throw new Error('COOKIE_SECRET is not configured')
}

app.use(cookieParser(cookieSecret))

app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/cart', cartRoutes)
app.use('/api/order', orderRoutes)

app.get('/api/health', (req,res) => {
    res.json({
        success: true,
        message: 'APIs are running'
    })
})

export default app