import { eq, sql } from "drizzle-orm";
import { db } from "../../db";
import { cartItems, carts, products, users } from "../../db/schema";


export async function getCart(userId: string) {
    const user = await db.query.users.findFirst({where: 
        eq(users.id, userId)
    })

    if(!user){
        return null
    }

    const [cart] = await db.select({
        cartId: carts.id,
        userId: carts.userId,
        createdAt: carts.createdAt
    })
    .from(carts)
    .where(eq(carts.userId, user.id))
    .limit(1)

    if(!cart){
        return null
    }

    const items = await db.select({
        cartItemId: cartItems.id,
        quantity: cartItems.quantity,
        product: {
            productId: products.id,
            name: products.name,
            price: products.price,
            units: products.units,
            status: products.status
        }
    })
    .from(cartItems)
    .innerJoin(
        products,
        eq(cartItems.productId, products.id)
    )
    .where(
        eq(cartItems.cartId, cart.cartId)
    )

    return {
        ...cart,
        items
    }
}

export async function addToCart(userId: string, productId: string, quantity: number) {
    if(!Number.isInteger(quantity) || quantity <= 0){
        return null
    }

    const user = await db.query.users.findFirst({where: eq(users.id, userId)})

    if(!user){
        return null
    }

    const product = await db.query.products.findFirst({where: eq(products.id, productId)})

    if(!product || product.status !== 'in_stock' || quantity > product.units){
        return null
    }

    const cart = await db.query.carts.findFirst({where: eq(carts.userId, user.id)})

    if(!cart){
        return null
    }

    const [cartProduct] = await db.insert(cartItems).values({
        productId: product.id,
        cartId: cart.id,
        quantity
    })
    .onConflictDoUpdate({
        target: [cartItems.cartId, cartItems.productId],
        set: {
            quantity: sql`${cartItems.quantity} + ${quantity}`
        },
        setWhere: sql`
            ${cartItems.quantity} + ${quantity} <= ${products.units}
        `
    })
    .returning()


    return cartProduct ?? null
}