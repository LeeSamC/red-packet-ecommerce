import {Response} from 'express'
import { AuthenticateRequest } from '../../middleware/authenticateAccessToken';
import { createOrderFromCart, getOrder, getOrders } from './order.service';
import z from 'zod';


export async function createOrderFromCartController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    try{
        const result = await createOrderFromCart(userId)

        if(!result){
            return res.status(400).json({error: 'Unable to create order from cart'})
        }

        return res.status(201).json({
            message: 'Successfully created order from cart',
            result
        })
    }catch (error){
        console.error(error)

        return res.status(500).json({error: 'Failed to create order from cart'})
    }
}

export async function getOrdersController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    try{
        const orders = await getOrders(userId)

        if (!orders) {
            return res.status(401).json({
                error: "User no longer exists"
            });
        }

        return res.status(200).json({orders})
    }catch (error){
        console.error(error)

        return res.status(500).json({error: 'Failed to fetch orders'})
    }
}

const orderIdSchema = z.object({
    orderId: z.uuid()
})

export async function  getOrderController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    const result = orderIdSchema.safeParse({orderId:req.params.id})

    if(!result.success){
        return res.status(400).json({
            error: 'Invalid order id',
            details: result.error.issues
        })
    }

    const {orderId} = result.data

    try{
        const order = await getOrder(userId, orderId)

        if(!order){
            return res.status(404).json({error: "Error not found"})
        }

        return res.status(200).json({order})
    }catch (error){
        console.error(error)

        return res.status(500).json({error: 'Failed to fetch order'})
    }
}