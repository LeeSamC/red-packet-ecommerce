import {Router} from 'express'
import { authenticateAccessToken } from '../../middleware/authenticateAccessToken'
import { getCartController } from './cart.controller'

const router = Router()

router.get('/:id', authenticateAccessToken, getCartController)

export default router