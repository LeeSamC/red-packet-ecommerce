import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import {ApiError} from '../../../client/src/libs/api'
import {getCurrentUser, loginUser, logoutUser, registerUser} from '../../../client/src/modules/auth/auth.api'
import {addProduct, editProduct, getAllProducts} from '../../../client/src/modules/product/product.api'
import {useAuthStore} from '../../../client/src/store/auth.store'

const fetchMock = vi.fn<typeof fetch>()
const user = {userId: 'user-1', firstName: 'Test', lastName: 'Customer', username: 'tester'}
const registration = {...user, password: 'Example-password-123!', confirmPassword: 'Example-password-123!'}

function jsonResponse(body: unknown, status = 200){
    return new Response(JSON.stringify(body), {
        status,
        headers: {'Content-Type': 'application/json'}
    })
}

beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
    useAuthStore.setState({user: null, isLoading: false, isInitialized: false})
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('client API requests', () => {
    it('rejects mismatched passwords before sending a registration request', async () => {
        await expect(registerUser({...registration, confirmPassword: 'different'}))
            .rejects.toThrow('Passwords do not match')
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('sends only registration fields to the auth endpoint', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({user}))
        await registerUser(registration)

        const [url, options] = fetchMock.mock.calls[0]!
        expect(url).toBe('http://localhost:3000/api/auth/register')
        expect(options?.credentials).toBe('include')
        expect(JSON.parse(options?.body as string)).toEqual({
            firstName: user.firstName,
            lastName: user.lastName,
            username: user.username,
            password: registration.password
        })
    })

    it('preserves invalid login errors without attempting token refresh', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({message: 'Invalid username or password'}, 401))
        await expect(loginUser({username: user.username, password: 'wrong'}))
            .rejects.toMatchObject({status: 401, message: 'Invalid username or password'})
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    it('refreshes an expired access token before retrying logout', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({error: 'Invalid token'}, 401))
            .mockResolvedValueOnce(jsonResponse({message: 'Tokens refreshed successfully'}))
            .mockResolvedValueOnce(jsonResponse({message: 'Successfully logged out'}))

        await expect(logoutUser()).resolves.toEqual({message: 'Successfully logged out'})
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            'http://localhost:3000/api/auth/logout',
            'http://localhost:3000/api/auth/refresh',
            'http://localhost:3000/api/auth/logout'
        ])
    })

    it('reports failed session refresh as an ApiError with status 401', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({error: 'Invalid token'}, 401))
            .mockResolvedValueOnce(jsonResponse({error: 'Invalid session'}, 401))

        await expect(getCurrentUser()).rejects.toBeInstanceOf(ApiError)
    })

    it('restores the current user in the auth store', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({user}))
        await useAuthStore.getState().checkAuth()

        expect(useAuthStore.getState()).toMatchObject({user, isLoading: false, isInitialized: true})
        expect(fetchMock.mock.calls[0]![0]).toBe('http://localhost:3000/api/auth/me')
    })

    it('uses the registration validation when registering through the store', async () => {
        await expect(useAuthStore.getState().register({...registration, confirmPassword: 'different'}))
            .rejects.toThrow('Passwords do not match')
        expect(fetchMock).not.toHaveBeenCalled()
        expect(useAuthStore.getState().isLoading).toBe(false)
    })

    it('includes pagination in the product list request', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({products: []}))
        await getAllProducts(2, 20)
        expect(fetchMock.mock.calls[0]![0]).toBe('http://localhost:3000/api/products/all?page=2&limit=20')
    })

    it('sends numeric stock and categoryId when creating a product', async () => {
        const input = {name: 'Lamp', categoryId: 'category-1', price: '19.99', units: 5}
        fetchMock.mockResolvedValueOnce(jsonResponse({product: {id: 'product-1', ...input}}))
        const response = await addProduct(input)

        expect(response.product.id).toBe('product-1')
        expect(JSON.parse(fetchMock.mock.calls[0]![1]?.body as string)).toEqual(input)
    })

    it('rejects empty updates but permits updating stock to zero', async () => {
        await expect(editProduct('product-1', {})).rejects.toThrow('Provide at least one field to update')
        await expect(editProduct('product-1', {name: undefined})).rejects.toThrow('Provide at least one field to update')
        expect(fetchMock).not.toHaveBeenCalled()

        fetchMock.mockResolvedValueOnce(jsonResponse({product: {id: 'product-1', units: 0}}))
        await editProduct('product-1', {units: 0})
        expect(JSON.parse(fetchMock.mock.calls[0]![1]?.body as string)).toEqual({units: 0})
    })
})
