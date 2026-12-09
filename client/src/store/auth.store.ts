import {create} from 'zustand'
import { getCurrentUser, loginUser, logoutUser, registerUser } from '../modules/auth/auth.api'
import type { RegisterUserInput, User } from '../modules/auth/auth.api'

export type { User } from '../modules/auth/auth.api'

type AuthState = {
    user: User | null
    isLoading: boolean
    isInitialized: boolean

    checkAuth: () => Promise<void>

    login: (
        username: string,
        password: string,
    ) => Promise<User>

    register: (
        data: RegisterUserInput
    ) => Promise<User>

    logout: () => Promise<void>
}

export const useAuthStore = create<AuthState>(
    (set) => ({
        user: null,
        isLoading: false,
        isInitialized: false,

        checkAuth:
            async() => {
                set({isLoading: true})

                try{
                    const result = await getCurrentUser()

                    set({user: result.user})
                }catch {
                    set({user: null})
                }finally{
                    set({
                        isLoading: false,
                        isInitialized: true
                    })
                }
            },

        login:
            async(username, password) => {
                set({isLoading: true})

                try{
                    const result = await loginUser({username, password})

                    set({user: result.user})
                    return result.user
                }finally {
                    set({isLoading: false})
                }
            },

        register:
            async(data) => {
                set({isLoading: true})

                try{
                    const result = await registerUser(data)

                    set({user: result.user})
                    return result.user
                }finally{
                    set({isLoading: false})
                }
            },

        logout:
            async() => {
                try{
                    await logoutUser()
                }finally{
                    set({user: null})
                }
            }
    })
)
