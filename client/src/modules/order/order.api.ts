import { api } from "../../libs/api";

export type Order = {
    id: string
    userId: string
    status: 'pending' | 'paid'
    totalAmount: string
    createdAt: string
    updatedAt: string
}

export type OrderItem = {
    id: string
    orderId: string
    productId: string
    quantity: number
    unitPrice: string
}

export type OrderWithItems = Order & {
    items: OrderItem[]
}

export async function createOrderFromCart(){
    return api<{
        message: string
        result: OrderWithItems
    }>('/order', {
        method: 'POST'
    })
}

export async function getOrders(){
    return api<{
        orders: Order[]
    }>('/order')
}

export async function getOrder(id: string){
    return api<{
        order: OrderWithItems
    }>(`/order/${encodeURIComponent(id)}`)
}
