import {useQuery, useMutation, useQueryClient, skipToken} from "@tanstack/react-query"
import { createOrderFromCart, getOrder, getOrders } from "../order.api"

import { useAuthStore } from "../../../store/auth.store"

export const OrderKeys = {
    all: ['orders'] as const,

    lists: () =>
        [...OrderKeys.all, 'list'] as const,
    list: (viewerId: string | null) =>
        [...OrderKeys.lists(), viewerId] as const,
    details: () =>
        [...OrderKeys.all, 'detail'] as const,
    detail: (id: string | undefined, viewerId: string | null) =>
        [...OrderKeys.details(), id, viewerId] as const
}

export function useGetOrders(){
    const viewerId = useAuthStore(state => state.user?.userId ?? null)
    const isInitialized = useAuthStore(state => state.isInitialized)
    const isLoading = useAuthStore(state => state.isLoading)

    return useQuery({
        queryKey: OrderKeys.list(viewerId),
        queryFn: isInitialized && viewerId && !isLoading ? getOrders : skipToken
    })
}

export function useGetOrder(id: string | undefined){
    const viewerId = useAuthStore(state => state.user?.userId ?? null)
    const isInitialized = useAuthStore(state => state.isInitialized)
    const isLoading = useAuthStore(state => state.isLoading)

    return useQuery({
        queryKey: OrderKeys.detail(id, viewerId),
        queryFn: isInitialized && viewerId && !isLoading && id ? () => getOrder(id) : skipToken
    })
}

export function useCreateOrderFromCart(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: createOrderFromCart,
        onMutate: () => useAuthStore.getState().user?.userId ?? null,
        onSuccess: async ({result}, _data, viewerId) => {
            if(viewerId && useAuthStore.getState().user?.userId === viewerId && result.userId === viewerId){
                queryClient.setQueryData(OrderKeys.detail(result.id, viewerId), {
                    order: result
                })
            }

            await queryClient.invalidateQueries({
                queryKey: OrderKeys.list(viewerId ?? null),
            })
        }
    })
}
