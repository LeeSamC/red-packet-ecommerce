import {useEffect} from "react"
import {useQuery, useMutation, useQueryClient, skipToken, type QueryClient} from "@tanstack/react-query"
import { getCurrentUser, type RegisterUserInput, type User } from "../auth.api"

import { ApiError } from "../../../libs/api"
import { useAuthStore } from "../../../store/auth.store"
import { CartKeys } from "../../cart/hooks/useCart"
import { OrderKeys } from "../../order/hooks/useOrder"
import { ProductKeys } from "../../product/hooks/useProduct"

export const AuthKeys = {
    all: ['auth'] as const,

    currentUser: () =>
        [...AuthKeys.all, 'currentUser'] as const
}

async function clearSessionQueries(queryClient: QueryClient){
    await Promise.all([
        queryClient.cancelQueries({queryKey: CartKeys.all}),
        queryClient.cancelQueries({queryKey: OrderKeys.all}),
        queryClient.cancelQueries({queryKey: ProductKeys.all})
    ])

    queryClient.removeQueries({queryKey: CartKeys.all})
    queryClient.removeQueries({queryKey: OrderKeys.all})
    await queryClient.invalidateQueries({queryKey: ProductKeys.all})
}

export function useGetCurrentUser(){
    const queryClient = useQueryClient()
    const user = useAuthStore(state => state.user)
    const isInitialized = useAuthStore(state => state.isInitialized)

    useEffect(() => {
        let viewerId = queryClient.getQueryData<{user: User | null}>(AuthKeys.currentUser())?.user?.userId ?? null

        function syncUser(){
            const state = useAuthStore.getState()
            if(!state.isInitialized) return

            const nextViewerId = state.user?.userId ?? null
            queryClient.setQueryData(AuthKeys.currentUser(), {user: state.user})

            if(viewerId !== nextViewerId){
                viewerId = nextViewerId
                void clearSessionQueries(queryClient)
            }
        }

        const unsubscribe = useAuthStore.subscribe(syncUser)
        syncUser()
        return unsubscribe
    }, [queryClient])

    return useQuery({
        queryKey: AuthKeys.currentUser(),
        // AuthInitializer owns the initial request; refetch explicitly rechecks the session.
        enabled: false,
        initialData: isInitialized ? {user} : undefined,
        queryFn: isInitialized ? async () => {
            const previousState = useAuthStore.getState()

            try{
                const result = await getCurrentUser()
                const state = useAuthStore.getState()

                if(state !== previousState || state.isLoading){
                    return {user: state.user}
                }

                useAuthStore.setState({user: result.user})
                return result
            }catch (error){
                const state = useAuthStore.getState()

                if(error instanceof ApiError && error.status === 401 && state === previousState && !state.isLoading){
                    useAuthStore.setState({user: null})
                }

                throw error
            }
        } : skipToken,
        retry: false
    })
}

export function useLoginUser(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: ({username, password}: {username: string; password: string}) =>
            useAuthStore.getState().login(username, password),
        onMutate: () => queryClient.cancelQueries({queryKey: AuthKeys.currentUser()}),
        onSuccess: async (user) => {
            useAuthStore.setState({isInitialized: true})
            queryClient.setQueryData(AuthKeys.currentUser(), {user})
            await clearSessionQueries(queryClient)
        }
    })
}

export function useRegisterUser(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (data: RegisterUserInput) =>
            useAuthStore.getState().register(data),
        onMutate: () => queryClient.cancelQueries({queryKey: AuthKeys.currentUser()}),
        onSuccess: async (user) => {
            useAuthStore.setState({isInitialized: true})
            queryClient.setQueryData(AuthKeys.currentUser(), {user})
            await clearSessionQueries(queryClient)
        }
    })
}

export function useLogoutUser(){
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async () => {
            useAuthStore.setState({isLoading: true})

            try{
                await useAuthStore.getState().logout()
            }finally{
                useAuthStore.setState({isLoading: false, isInitialized: true})
            }
        },
        onMutate: () => queryClient.cancelQueries({queryKey: AuthKeys.currentUser()}),
        onSettled: async () => {
            queryClient.setQueryData(AuthKeys.currentUser(), {user: useAuthStore.getState().user})
            await clearSessionQueries(queryClient)
        }
    })
}
