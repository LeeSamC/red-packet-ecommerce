import {describe, expect, it} from 'vitest'
import {getAuthRedirect} from '../../../client/src/modules/auth/auth.redirect'

describe('post-login destination', () => {
    it('preserves the requested cart path, query, and fragment', () => {
        expect(getAuthRedirect({from: '/cart?view=saved#bag-content'})).toBe('/cart?view=saved#bag-content')
    })

    it.each([undefined, null, {}, {from: 123}, {from: ''}])('defaults to the homepage without a saved destination: %j', state => {
        expect(getAuthRedirect(state)).toBe('/')
    })

    it.each([
        'https://example.com/cart', '//example.com/cart', '/\\example.com/cart',
        'javascript:alert(1)', '/%2f%2fexample.com/cart', '/%5cexample.com/cart',
        '/cart\n', '/%00cart', '/%zz', '/login', '/login?next=/cart', '/register',
        '/register/', '/cart/../login', '/%6cogin',
    ])('rejects unsafe destinations and authentication loops: %s', from => {
        expect(getAuthRedirect({from})).toBe('/')
    })
})
