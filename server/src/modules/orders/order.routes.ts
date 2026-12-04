import { Router } from "express";
import { authenticateAccessToken } from "../../middleware/authenticateAccessToken";
import { createOrderFromCartController, getOrderController, getOrdersController } from "./order.controller";

const router = Router()

router.post('/', authenticateAccessToken, createOrderFromCartController)

router.get('/', authenticateAccessToken, getOrdersController)

router.get('/:id', authenticateAccessToken, getOrderController)

export default router