import { api } from "../../libs/api";

export type CartItem = {
    cartItemId: string
    quantity: number
    product: {
        productId: string
        name: string
        price: string
        units: number
        status: 'in_stock' | 'out_of_stock'
    }
}

export type Cart = {
    cartId: string
    userId: string
    createdAt: string
    items: CartItem[]
}

export type CartItemWrite = {
    id: string
    productId: string
    cartId: string
    quantity: number
}

export type AddToCartInput = {
    productId: string
    quantity: number
}

export type UpdateCartItemInput = {
    cartItemId: string
    quantity: number
}

export async function getCart(){
    return api<{
        cart: Cart
    }>('/cart')
}

export async function addToCart(
    data: AddToCartInput
){
    return api<{
        message: string
        cartItem: CartItemWrite
    }>('/cart', {
        method: 'POST',
        body: data
    })
}

export async function editCartItem(
    data: UpdateCartItemInput
){
    return api<{
        message: string
        updatedCartItem: CartItemWrite
    }>('/cart', {
        method: 'PATCH',
        body: data
    })
}

export async function deleteCartItem(id: string){
    return api<{
        message: string
    }>('/cart', {
        method: 'DELETE',
        body: {
            cartItemId: id
        }
    })
}
