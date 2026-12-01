import { Response } from "express";
import { AuthenticateRequest } from "../../middleware/authenticateAccessToken";
import { getCart } from "./cart.service";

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