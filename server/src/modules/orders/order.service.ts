import { desc, eq, and } from "drizzle-orm";
import { db } from "../../db";
import { cartItems, carts, orderItems, orders, products, users } from "../../db/schema";

export async function createOrderFromCart(userId: string){
    const user = await db.query.users.findFirst({where: eq(users.id, userId)})

    if(!user){
        return null
    }

    return db.transaction(async (tx) => {
        const [cart] = await tx.select({
            id: carts.id
        })
        .from(carts)
        .where(eq(carts.userId, user.id))
        .limit(1)

        if(!cart){
            return null
        }

        const items = await tx.select({
            productId: products.id,
            quantity: cartItems.quantity,
            unitPrice: products.price,
            units: products.units,
            status: products.status
        })
        .from(cartItems)
        .innerJoin(
            products,
            eq(cartItems.productId, products.id)
        )
        .where(eq(cartItems.cartId, cart.id))

        if(items.length === 0){
            return null
        }

        let totalCents = 0n

        for(const item of items){
            if(!Number.isInteger(item.quantity) || item.quantity < 1 || item.status !== 'in_stock' || item.quantity > item.units){
                return null
            }

            // Only accept nonnegative prices with up to two decimal
            if(!/^\d+(?:\.\d{1,2})?$/.test(item.unitPrice)){
                return null
            }

            const [whole, fraction = ""] = item.unitPrice.split(".")

            const unitPriceCents = 
                BigInt(whole) * 100n +
                BigInt(fraction.padEnd(2, "0"))

            totalCents += unitPriceCents * BigInt(item.quantity)
        }

        if(totalCents > 9_999_999_999n){
            return null
        }

        const totalAmount = 
            `${totalCents / 100n}.` + 
            (totalCents % 100n).toString().padStart(2, "0")

        const [order] = await tx.insert(orders).values({
            userId,
            status: 'pending',
            totalAmount
        })
        .returning()

        if(!order){
            throw new Error('Failed to create order')
        }

        const savedItems = await tx.insert(orderItems).values(
            items.map((item) => ({
                orderId: order.id,
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice
            }))
        )
        .returning()

        return {
            ...order,
            items: savedItems
        }
    })
}

export async function getOrders(userId: string){
    const user = await db.query.users.findFirst({where: eq(users.id, userId)})

    if(!user){
        return null
    }

    return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt))


}

export async function getOrder(userId: string, orderId: string){
    const [order] = await db.select().from(orders).where(
        and(
            eq(orders.id, orderId),
            eq(orders.userId, userId)
        )
    )
    .limit(1)

    if(!order){
        return null
    }

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(orderItems.id)

    return {
        ...order,
        items
    }
}