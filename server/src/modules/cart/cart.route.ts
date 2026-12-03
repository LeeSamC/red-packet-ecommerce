import {Router} from 'express'
import { authenticateAccessToken } from '../../middleware/authenticateAccessToken'
import { addToCartController, deleteCartItemController, editCartItemController, getCartController } from './cart.controller'

const router = Router()

router.get('/', authenticateAccessToken, getCartController)

router.post('/', authenticateAccessToken, addToCartController)

router.patch('/', authenticateAccessToken, editCartItemController)

router.delete('/',authenticateAccessToken, deleteCartItemController)

export default router