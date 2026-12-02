import {Router} from 'express'
import { authenticateAccessToken } from '../../middleware/authenticateAccessToken'
import { addToCartController, getCartController } from './cart.controller'

const router = Router()

router.get('/:id', authenticateAccessToken, getCartController)

router.get('/:id', authenticateAccessToken, addToCartController)

export default router