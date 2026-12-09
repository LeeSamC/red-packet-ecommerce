import { asc, desc, eq, inArray, and } from "drizzle-orm";
import { db } from "../../db";
import { categories, products, users, media, productMedia } from "../../db/schema";


export async function getAllProducts(limit: number, offset: number){

    const allProducts = await db.select({
        productId: products.id,
        name: products.name,
        description: products.description,
        price: products.price,
        units: products.units,
        status: products.status,
        createdAt: products.createdAt,

        categoryId: categories.id,
        categoryName: categories.name,

        ownerId: users.id,
        ownerName: users.username

    })
    .from(products)
    .leftJoin(
        categories,
        eq(products.categoryId, categories.id)
    )
    .innerJoin(
        users,
        eq(products.ownerId, users.id)
    )
    .orderBy(desc(products.createdAt))
    .limit(limit)
    .offset(offset)

    if(allProducts.length === 0) {
        return []
    }

    const productIds = allProducts.map(product => product.productId)

    const mediaRows = await db.select({
        productId: productMedia.productId,
        media: {
            id: media.id,
            storageKey: media.storageKey,
            mimeType: media.mimeType,
            width: media.width,
            height: media.height,
            position: productMedia.position,
            altText: productMedia.altText
        }
    })
    .from(productMedia)
    .innerJoin(
        media,
        eq(productMedia.mediaId, media.id)
    )
    .where(inArray(productMedia.productId, productIds))
    .orderBy(asc(productMedia.position))

    type ProductMediaItem = (typeof mediaRows)[number]['media']

    const mediaByProduct = new Map<string, ProductMediaItem[]>()

    for(const row of mediaRows){
        const items = mediaByProduct.get(row.productId)

        if(items){
            items.push(row.media)
        }else{
            mediaByProduct.set(row.productId, [row.media])
        }
    }

    return allProducts.map(product => ({
        ...product,
        media: mediaByProduct.get(product.productId) ?? []
    }))

} 

export async function getProduct(productId: string){
    const [product] = await db.select({
        productId: products.id,
        name: products.name,
        description: products.description,
        price: products.price,
        units: products.units,
        status: products.status,
        createdAt: products.createdAt,

        categoryId: categories.id,
        categoryName: categories.name,

        ownerId: users.id,
        ownerName: users.username

    })
    .from(products)
    .leftJoin(
        categories,
        eq(products.categoryId, categories.id)
    )
    .innerJoin(
        users,
        eq(products.ownerId, users.id)
    )
    .where(
        eq(products.id, productId)
    )
    .limit(1)

    if(!product){
        return null
    }

    const mediaRows = await db.select({
        productId: productMedia.productId,
        media: {
            id: media.id,
            storageKey: media.storageKey,
            mimeType: media.mimeType,
            width: media.width,
            height: media.height,
            position: productMedia.position,
            altText: productMedia.altText
        }
    })
    .from(productMedia)
    .innerJoin(
        media,
        eq(productMedia.mediaId, media.id)
    )
    .where(
        eq(productMedia.productId, productId)
    )
    .orderBy(asc(productMedia.position))

    return {
        ...product,
        media: mediaRows.map(row => row.media)
    }

}

export async function addProduct(userId: string, name: string, price: string, units: number, categoryId: string, description?: string){
    const user = await db.query.users.findFirst({where:
        eq(users.id, userId)
    })

    if(!user){
        return null
    }

    const [newProduct] = await db.insert(products).values({
        name,
        description,
        categoryId,
        ownerId: user.id,
        price,
        units,
        status: units > 0 ? 'in_stock': 'out_of_stock',
        updatedAt: new Date()
    })
    .returning()

    return newProduct ?? null
}

export async function editProduct(userId: string, productId: string, name?: string, price?: string, units?: number, description?: string){
    const changes: Partial<typeof products.$inferInsert> = {
        name,
        description,
        price,
        units,
        updatedAt: new Date()
    }

    if(units !== undefined) {
        changes.status = units > 0 
            ? 'in_stock'
            : 'out_of_stock'
    }

    const [updatedProduct]  = await db.update(products)
        .set(changes)
        .where(
            and(
                eq(products.id, productId),
                eq(products.ownerId, userId)
            )
        )
        .returning()

    return updatedProduct ?? null
}

