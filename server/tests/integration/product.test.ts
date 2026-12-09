import { describe, it, expect, afterEach, beforeEach, afterAll } from "vitest";
import request from 'supertest'

import { db, pool } from "../../src/db";
import { categories, media, productMedia, products, users } from "../../src/db/schema";
import app from "../../src/app";

import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";


describe('products API with PostgreSQL', () => {
    let seller: ReturnType<typeof request.agent>
    let ownerId: string
    let categoryId: string
    let usernames: string[]
    let mediaIds: string[]

    async function registerUser() {
        const username = `product_${randomUUID()}`
        usernames.push(username)

        const client = request.agent(app)

        const response = await client
            .post('/api/auth/register')
            .send({
                firstName: 'Test',
                lastName: 'Seller',
                username,
                password: 'Example-password-123!',
            })

        expect(response.status, JSON.stringify(response.body)).toBe(201)

        return {
            client,
            userId: response.body.user.userId as string
        }
    }

    function productData() {
        return {
            name: 'Desk lamp',
            description: 'A small desk lamp',
            price: '19.99',
            units: 5,
            categoryId
        }
    }

    async function seedProduct(
        overrides: Partial<typeof products.$inferInsert> = {},
    ) {
        const [product] = await db.insert(products).values({
            ...productData(),
            ownerId,
            status: 'in_stock',
            updatedAt: new Date(),
            ...overrides
        })
        .returning()

        return product!
    }

    beforeEach(async () => {
        usernames = []
        mediaIds = []
        categoryId = randomUUID()

        await db.insert(categories).values({
            id: categoryId,
            name: 'Test lighting'
        })

        const registered = await registerUser()

        seller = registered.client
        ownerId = registered.userId
    })

    afterEach(async () => {
        if(mediaIds.length > 0){
            await db.delete(media).where(inArray(media.id, mediaIds))
        }

        if(usernames.length > 0) {
            await db.delete(users).where(
                inArray(users.username, usernames)
            )
        }

        await db.delete(categories).where(
            eq(categories.id, categoryId)
        )
    })

    afterAll(async () => {
        await pool.end()
    })

    it.each([
        {units: 5, status: 'in_stock'},
        {units: 0, status: 'out_of_stock'},
    ])('creates a product with $units units and status $status', async({units, status}) => {
        const response = await seller
            .post('/api/products')
            .send({
                ...productData(),
                units,
            })

        expect(response.status, JSON.stringify(response.body)).toBe(201)

        expect(response.body.product).toMatchObject({
            name: 'Desk lamp',
            ownerId,
            categoryId,
            price: '19.99',
            units,
            status
        })

        const saved = await db.query.products.findFirst({where:
            eq(products.id, response.body.product.id),
        })

        expect(saved).toMatchObject({
            name: 'Desk lamp',
            ownerId,
            categoryId,
            units,
            status
        })
    })

    it('rejects product creation without authentication', async () => {
        await request(app)
            .post('/api/products')
            .send(productData())
            .expect(401)

        const saved = await db.query.products.findFirst({where: 
            eq(products.ownerId, ownerId)
        })

        expect(saved).toBeUndefined()
    })

    it.each([
        {field: 'name', value: ' '},
        {field: 'price', value: 19.99},
        {field: 'price', value: '19.999'},
        {field: 'units', value: -1},
        {field: 'categoryId', value: 'not-a-uuid'},
    ])('rejects invalid $field: $value', async ({field, value}) => {
        const response = await seller
            .post('/api/products')
            .send({
                ...productData(),
                [field]: value
            })

        expect(response.status).toBe(400)

        expect(response.body.details).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    path: [field]
                })
            ])
        )

        const saved = await db.query.products.findFirst({where: 
            eq(products.ownerId, ownerId)
        })

        expect(saved).toBeUndefined()
    })

    it('rejects a category UUID that does not exist', async () => {
        const response = await seller
            .post('/api/products')
            .send({
                ...productData(),
                categoryId: randomUUID()
            })

        expect(response.status).toBe(400)
        expect(response.body.error).toBe('Invalid product category or owner')

        const saved = await db.query.products.findFirst({where:
            eq(products.ownerId, ownerId)
        })

        expect(saved).toBeUndefined()
    })

    it('allows a guest to fetch a product', async () => {
        const product = await seedProduct()

        const response = await request(app)
            .get(`/api/products/${product.id}`)
            .expect(200)

        expect(response.body.product).toMatchObject({
            productId: product.id,
            name: 'Desk lamp',
            description: 'A small desk lamp',
            price: '19.99',
            categoryId,
            categoryName: 'Test lighting',
            ownerId,
            media: [],
        })

        expect(response.body.product).not.toHaveProperty('passwordHash')
    })

    it('rejects an invalid product ID', async () => {
        const response = await request(app)
            .get('/api/products/not-a-uuid')
            .expect(400)

        expect(response.body.error).toBe('Invalid product ID')
    })

    it('returns the same flat media items in list and detail responses', async () => {
        const product = await seedProduct()
        const mediaId = randomUUID()
        mediaIds.push(mediaId)

        await db.insert(media).values({
            id: mediaId,
            uploadedBy: ownerId,
            storageKey: `test/${mediaId}.jpg`,
            mimeType: 'image/jpeg'
        })
        await db.insert(productMedia).values({
            productId: product.id,
            mediaId,
            position: 0,
            altText: 'Desk lamp'
        })

        const detail = await request(app).get(`/api/products/${product.id}`).expect(200)
        const list = await request(app).get('/api/products/all').expect(200)
        const listedProduct = list.body.products.find(
            (item: {productId: string}) => item.productId === product.id
        )

        expect(detail.body.product.media).toEqual([{
            id: mediaId,
            storageKey: `test/${mediaId}.jpg`,
            mimeType: 'image/jpeg',
            width: null,
            height: null,
            position: 0,
            altText: 'Desk lamp'
        }])
        expect(listedProduct.media).toEqual(detail.body.product.media)
    })

    it('return 404 for a product that does not exists', async () => {
        const response = await request(app)
            .get(`/api/products/${randomUUID()}`)
            .expect(404)

        expect(response.body.message).toBe('Product not found')
    })

    it('lists products newest first and applies paginatio', async () => {
        const older = await seedProduct({
            name: 'Older lamp',
            createdAt: new Date('2025-01-01T00:00:00Z')
        })

        const newer = await seedProduct({
            name: 'Newer lamp',
            createdAt: new Date('2025-01-02T00:00:00Z'),
        })

        const firstPage = await request(app)
            .get('/api/products/all')
            .query({page:1, limit:1})
            .expect(200)

        expect(firstPage.body.products).toHaveLength(1)
        expect(firstPage.body.products[0].productId).toBe(newer.id)

        const secondPage = await request(app)
            .get('/api/products/all')
            .query({ page: 2, limit: 1 })
            .expect(200)

        expect(secondPage.body.products).toHaveLength(1)
        expect(secondPage.body.products[0].productId).toBe(older.id)
    })

    it('allows the owner to edit a product and update stock status', async () => {
        const product = await seedProduct()

        const response = await seller
            .patch(`/api/products/${product.id}`)
            .send({
                name: 'Updated desk lamp',
                units: 0
            })
            .expect(200)

        expect(response.body.product).toMatchObject({
            id: product.id,
            name: 'Updated desk lamp',
            units: 0,
            status: 'out_of_stock',
            price: '19.99',
        })

        const saved = await db.query.products.findFirst({
            where: eq(products.id, product.id),
        })

        expect(saved).toMatchObject({
            name: 'Updated desk lamp',
            units: 0,
            status: 'out_of_stock',
            price: '19.99',
        })
    })

    it('prevents another user from editing another owners product', async () => {
        const product = await seedProduct()
        const otherUser = await registerUser()

        await otherUser.client
            .patch(`/api/products/${product.id}`)
            .send({ name: 'Unauthorized change' })
            .expect(404)

        const saved = await db.query.products.findFirst({where:
            eq(products.id, product.id)
        })

        expect(saved!.name).toBe('Desk lamp')
        expect(saved!.ownerId).toBe(ownerId)
    })

    it('rejects editing without authentication', async () => {
        const product = await seedProduct()

        await request(app)
        .patch(`/api/products/${product.id}`)
        .send({ name: 'Unauthorized change' })
        .expect(401)

        const saved = await db.query.products.findFirst({
        where: eq(products.id, product.id),
        })

        expect(saved!.name).toBe('Desk lamp')
    })

    it('rejects an empty update', async () => {
        const product = await seedProduct()

        await seller
        .patch(`/api/products/${product.id}`)
        .send({})
        .expect(400)
    })

    it('returns 404 when editing a nonexistent product', async () => {
        await seller
        .patch(`/api/products/${randomUUID()}`)
        .send({ name: 'Updated lamp' })
        .expect(404)
    })
})
