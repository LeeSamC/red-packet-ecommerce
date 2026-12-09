import { api } from "../../libs/api";

type ProductFields = {
    name: string
    description: string | null
    ownerId: string
    price: string
    units: number
    status: 'in_stock' | 'out_of_stock'
    createdAt: string
}

export type ProductMedia = {
    id: string
    storageKey: string
    mimeType: string
    width: number | null
    height: number | null
    position: number
    altText: string | null
}

export type Product = ProductFields & {
    productId: string
    categoryId: string | null
    categoryName: string | null
    ownerName: string
    media: ProductMedia[]
}

export type ProductWrite = ProductFields & {
    id: string
    categoryId: string
    updatedAt: string
}

export type CreateProductInput = {
    name: string
    description?: string
    categoryId: string
    price: string
    units: number
}

export type UpdatedProductInput = Partial<
    Pick<CreateProductInput, 'name' | 'description' | 'price' | 'units'>
>

export async function getAllProducts(page = 1, limit = 10) {
    const query = new URLSearchParams({page: String(page), limit: String(limit)})

    return api<{
        products: Product[]
    }>(`/products/all?${query}`)
}

export async function getProduct(id: string){
    return api<{
        product: Product
    }>(`/products/${id}`)
}

export async function addProduct(
    data: CreateProductInput
){
    return api<{
        message: string
        product: ProductWrite
    }>('/products', {
        method: 'POST',
        body: data
    })
}

export async function editProduct(id: string, data: UpdatedProductInput){
    if(!['name', 'description', 'price', 'units'].some(
        field => data[field as keyof UpdatedProductInput] !== undefined
    )){
        throw new Error('Provide at least one field to update')
    }

    return api<{
        message: string
        product: ProductWrite
    }>(`/products/${id}`, {
        method: 'PATCH',
        body: data
    })
}
