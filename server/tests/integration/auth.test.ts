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

    it('returns the same user shape for registration, login and session initialization', async () => {
        const client = request.agent(app)
        const registration = await client
            .post('/api/auth/register')
            .send(registrationData())
            .expect(201)

        expect(registration.body.user.userId).toEqual(expect.any(String))

        const login = await client
            .post('/api/auth/login')
            .send({username, password})
            .expect(200)

        expect(login.body.user).toEqual(registration.body.user)

        const currentUser = await client.get('/api/auth/me').expect(200)
        expect(currentUser.body.user).toEqual(registration.body.user)
        expect(currentUser.headers['cache-control']).toBe('no-store')
    })

    it('revokes the current session and clears cookies on logout', async () => {
        const client = request.agent(app)
        const registration = await client
            .post('/api/auth/register')
            .send(registrationData())
            .expect(201)

        const originalCookies = registration.headers['set-cookie'] as unknown as string[]
        const cookieHeader = originalCookies.map(cookie => cookie.split(';')[0]).join('; ')
        const response = await client.post('/api/auth/logout').expect(200)

        expect(response.headers['set-cookie']).toEqual(expect.arrayContaining([
            expect.stringMatching(/^accessToken=;/),
            expect.stringMatching(/^refreshToken=;/)
        ]))

        const session = await db.query.refreshTokens.findFirst({where:
            eq(refreshTokens.userId, registration.body.user.userId)
        })
        expect(session?.revoked).toBe(true)

        await client.get('/api/auth/me').expect(401)
        await request(app).get('/api/auth/me').set('Cookie', cookieHeader).expect(401)
        await request(app).post('/api/auth/refresh').set('Cookie', cookieHeader).expect(401)
    })

    it('requires authentication for current user and logout', async () => {
        await request(app).get('/api/auth/me').expect(401)
        await request(app).post('/api/auth/logout').expect(401)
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
