import {Router} from 'express'
import { optionalAuthenticateToken } from '../../middleware/optionalAuthenticateToken'
import { addProductController, editProductController, getAllProductsController, getProductController } from './products.controller'
import { authenticateAccessToken } from '../../middleware/authenticateAccessToken'

const router = Router()

router.get('/all', optionalAuthenticateToken, getAllProductsController)

router.get('/:id', optionalAuthenticateToken, getProductController)

router.post('/', authenticateAccessToken, addProductController)

router.patch('/:id', authenticateAccessToken, editProductController)

export default router