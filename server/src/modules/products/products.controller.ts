import type {Response} from 'express'
import {z} from 'zod'

import { AuthenticateRequest } from "../../middleware/authenticateAccessToken";
import { addProduct, editProduct, getAllProducts, getProduct } from './products.service';
import { DrizzleQueryError } from 'drizzle-orm';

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

const productSchema = z.object({
    name: z.string().trim().min(1, 'Must have a name').max(50, 'Max of 50 characters'),
    description: z.string().optional(),
    price: z.string().regex( /^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/,
        'Price must be between 0 and 99999999.99 with at most 2 decimal places'),
    units: z.number().int().min(0).max(2147483647),
    categoryId: z.uuid()
})

const editProudctSchema = productSchema.pick({
    name: true,
    description: true,
    price: true,
    units: true
})
.partial()
.strict()
.refine(
    data =>
        data.name !== undefined ||
        data.description !== undefined||
        data.price !== undefined ||
        data.units !== undefined,
        {
            message: 'Provide at least one field to update'
        }
)


export async function addProductController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    const result = productSchema.safeParse(req.body)

    if(!result.success){
        return res.status(400).json({
            error: 'Invalid product data',
            details: result.error.issues
        })
    }
    
    const {name, description, price, units, categoryId} = result.data

    try{
        const newProduct = await addProduct(userId, name, price, units, categoryId, description)

        if(!newProduct){
            return res.status(401).json({
                error: 'User no longer exists'
            })
        }

        return res.status(201).json({
            message: 'Product created successfully',
            product: newProduct
        })
    }catch (error){

        const databaseError = error instanceof DrizzleQueryError
            ? error.cause
            : error

        if(typeof databaseError === 'object' && databaseError !== null && 'code' in databaseError && databaseError.code === '23503'){
            return res.status(400).json({
                error: 'Invalid product category or owner'
            })
        }

        console.error(error)

        return res.status(500).json({error: 'Failed to create product'})


    }
}

export async function editProductController(req: AuthenticateRequest, res: Response){
    const userId = req.user?.userId

    if(!userId){
        return res.status(401).json({error: 'Authentication required'})
    }

    const idResult = z.uuid().safeParse(req.params.id)

    if(!idResult.success){
        return res.status(400).json({
            error: 'Invalid product ID'
        })
    }

    const result = editProudctSchema.safeParse(req.body)

    if(!result.success){
        return res.status(400).json({
            error: 'Invalid product data',
            details: result.error.issues
        })
    }

    const productId = idResult.data
    const {name, description, price, units} = result.data

    try{
        const updatedProduct = await editProduct(userId, productId, name, price, units, description)

        if(!updatedProduct){
            return res.status(404).json({
                error: 'Product not found'
            })
        }

        return res.status(200).json({
            message: 'Product updated succesfully',
            product: updatedProduct
        })
    }catch (error) {
        console.error(error)

        return res.status(500).json({
            error: 'Failed to update product'
        })
    }
}