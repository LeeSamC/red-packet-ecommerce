import {useQuery, useMutation, useQueryClient, skipToken} from "@tanstack/react-query"
import { addToCart, deleteCartItem, editCartItem, getCart } from "../cart.api"

import { useAuthStore } from "../../../store/auth.store"

export const CartKeys = {
    all: ['cart'] as const,

    detail: (viewerId: string | null) =>
        [...CartKeys.all, viewerId] as const
}

export function useGetCart(){
    const viewerId = useAuthStore(state => state.user?.userId ?? null)
    const isInitialized = useAuthStore(state => state.isInitialized)
    const isLoading = useAuthStore(state => state.isLoading)

    return useQuery({
        queryKey: CartKeys.detail(viewerId),
        queryFn: isInitialized && viewerId && !isLoading ? getCart : skipToken
    })
}

export function useAddToCart(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: addToCart,
        onMutate: () => useAuthStore.getState().user?.userId ?? null,
        onSuccess: async (_result, _data, viewerId) => {
            await queryClient.invalidateQueries({
                queryKey: CartKeys.detail(viewerId ?? null),
            })
        }
    })
}

export function useEditCartItem(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: editCartItem,
        onMutate: () => useAuthStore.getState().user?.userId ?? null,
        onSuccess: async (_result, _data, viewerId) => {
            await queryClient.invalidateQueries({
                queryKey: CartKeys.detail(viewerId ?? null),
            })
        }
    })
}

export function useDeleteCartItem(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: deleteCartItem,
        onMutate: () => useAuthStore.getState().user?.userId ?? null,
        onSuccess: async (_result, _id, viewerId) => {
            await queryClient.invalidateQueries({
                queryKey: CartKeys.detail(viewerId ?? null),
            })
        }
    })
}
