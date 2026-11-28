import type {Response} from 'express'
import {z} from 'zod'

import { AuthenticateRequest } from "../../middleware/authenticateAccessToken";
import { getAllProducts, getProduct } from './products.service';

export async function getAllProductsController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId ?? null

    try{
        const page = Math.max(Number.parseInt(String(req.query.page), 10) || 1, 1)
        const limit = Math.min(Math.max(Number.parseInt(String(req.query.limit), 10) || 10, 1), 50)
        const offset = (page - 1) * limit

        const allProductsResult = await getAllProducts(limit, offset)

        if(allProductsResult.length === 0){
            return res.status(404).json({message: 'No products found'})
        }

        return res.status(200).json({products: allProductsResult})
    }catch (error) {
        console.log(error)

        return res.status(500).json({error: 'Failed to fetch all products'})
    }
}

export async function getProductController(req: AuthenticateRequest, res: Response){
    const result = z.uuid().safeParse(req.params.id)

    if(!result.success) {
        return res.status(400).json({error: 'Invalid product ID'})
    }
    
    const productId = result.data
    
    try{
        const productResult = await getProduct(productId)

        if(!productResult){
            return res.status(404).json({message: 'Product not found'})
        }

        return res.status(200).json({product: productResult})

    }catch (error){
        console.log(error)

        return res.status(500).json({error: 'Failed to fetch product'})
    }
}