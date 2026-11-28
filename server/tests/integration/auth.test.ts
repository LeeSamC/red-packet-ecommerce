import {randomUUID} from 'node:crypto'
import bcrypt from 'bcryptjs'
import {eq} from 'drizzle-orm'
import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe,expect, it } from 'vitest'

import app from '../../src/app'
import {db, pool} from '../../src/db'
import { refreshTokens, users } from '../../src/db/schema'

describe('authentication API with PostgreSQL', () => {
    let username: string
    const password = 'Example-password-123!'

    beforeEach(() => {
        username = `it_${randomUUID()}`
    })

    afterEach(async () => {
        await db.delete(users).where(eq(users.username, username))
    })

    afterAll(async () => {
        await pool.end()
    })

    function registrationData() {
        return {
            firstName: 'Test',
            lastName: 'Customer',
            username,
            password
        }
    }

    it('registers a user and stores a hashed password and session', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send(registrationData())

        expect(response.status).toBe(201)
        expect(response.body.success).toBe(true)
        expect(response.body.user.username).toBe(username)
        expect(response.body.user).not.toHaveProperty('passwordHash')

        const user = await db.query.users.findFirst({where:
            eq(users.username, username)
        })

        expect(user).toBeDefined()
        expect(user!.passwordHash).not.toBe(password)
        expect(await bcrypt.compare(password, user!.passwordHash)).toBe(true)

        const session = await db.select().from(refreshTokens).where(
            eq(refreshTokens.userId, user!.id)
        )

        expect(session).toHaveLength(1)
        expect(session[0]!.revoked).toBe(false)
    })

    it('rejects a duplicate username', async () => {
        await request(app)
            .post('/api/auth/register')
            .send(registrationData())
            .expect(201)

        await request(app)
            .post('/api/auth/register')
            .send(registrationData())
            .expect(401)
    })

    it('rejects a password shorter than eight characters', async () => {
        const response = await request(app)
            .post('/api/auth/register')
            .send({
                ...registrationData(),
                password: 'short'
            })

        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual(
            expect.arrayContaining([
                expect.objectContaining({path: 'password'})
            ]),
        )

        const user = await db.query.users.findFirst({where: 
            eq(users.username, username)
        })

        expect(user).toBeUndefined()
    })
})