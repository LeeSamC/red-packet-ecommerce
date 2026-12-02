import { Response } from "express";
import { AuthenticateRequest } from "../../middleware/authenticateAccessToken";
import { addToCart, getCart } from "./cart.service";
import z from "zod";

export async function getCartController(req: AuthenticateRequest, res:Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    try{
        const cart = await getCart(userId)

        if(!cart){
            return res.status(404).json({error: 'Cart not found'})
        }

        return res.status(200).json({cart})
    }catch (error){
        console.error(error)

        return res.status(500).json({error: 'Failed to fetch cart'})
    }


}

const addToCartSchema = z.object({
    productId: z.uuid(),
    quantity: z.number().int().min(1).max(2147483647)
}).strict()

export async function addToCartController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    const result = addToCartSchema.safeParse(req.body)

    if(!result.success){
        return res.status(400).json({
            error: 'Invalid cart item data',
            details: result.error.issues
        })
    }

    const {productId, quantity} = result.data

    try{
        const cartItem = await addToCart(userId, productId,quantity)

        if(!cartItem){
            return res.status(400).json({error: 'Unable to add item. User, cart or product may be missing, or stock may be insufficient'})
        }

        return res.status(200).json({
            message: 'Cart updated successfully',
            cartItem
        })
    }catch (error) {
        console.error(error)
        return res.status(500).json({
            error: 'Failed to add item to cart'
        })
    }
}