import {describe, expect, it} from 'vitest'
import {hashToken} from '../../src/utils/hashToken'

describe('hashToken', () => {
    it('returns the expected SHA-256 hexadecimal digest', () => {

        const token = 'abc'

        const result = hashToken(token)

        expect(result).toBe(
            'ba7816bf8f01cfea414140de5dae2223' +
            'b00361a396177a9cb410ff61f20015ad',
        )
    })
})