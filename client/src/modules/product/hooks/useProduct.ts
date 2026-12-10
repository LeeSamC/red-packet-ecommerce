import {useQuery, useMutation, useQueryClient, skipToken} from "@tanstack/react-query"
import { addProduct, getAllProducts, getProduct, editProduct, type UpdatedProductInput } from "../product.api"

import { useAuthStore } from "../../../store/auth.store"

export const ProductKeys = {
    all: ['products'] as const,

    lists: () => 
        [...ProductKeys.all, 'list'] as const,
    list: (page: number, limit: number, viewerId: string | null) =>
        [...ProductKeys.lists(), viewerId, {page, limit}] as const,
    details: () =>
        [...ProductKeys.all, 'detail'] as const,
    detail: (id: string | undefined) => 
        [...ProductKeys.details(), id] as const
}

export function useGetAllProducts(page = 1, limit = 10){
    const viewerId = useAuthStore(state => state.user?.userId ?? null)
    const isInitialized = useAuthStore(state => state.isInitialized)

    return useQuery({
        queryKey: ProductKeys.list(page, limit, viewerId),
        queryFn: isInitialized ? () => getAllProducts(page, limit) : skipToken,
        placeholderData: (previousData, previousQuery) =>
            previousQuery?.queryKey[2] === viewerId ? previousData : undefined
    })
}

export function useGetProduct(id: string | undefined) {
    const viewerId = useAuthStore(state => state.user?.userId ?? null)
    const isInitialized = useAuthStore(state => state.isInitialized)

    return useQuery({
        queryKey: [...ProductKeys.detail(id), viewerId] as const,
        queryFn: isInitialized && id ? () => getProduct(id) : skipToken
    })
}

export function useAddProduct(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: addProduct,
        onSuccess: async () => {
            await queryClient.invalidateQueries({
                queryKey: ProductKeys.lists(),
            })
        }
    })
}

export function useEditProduct(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({id, data}: {id: string; data: UpdatedProductInput}) =>
            editProduct(id, data),

        onSuccess: async (_result, {id}) => {
            await Promise.all([
                queryClient.invalidateQueries({queryKey: ProductKeys.lists()}),
                queryClient.invalidateQueries({queryKey: ProductKeys.detail(id)})
            ])
        }
    })
}
