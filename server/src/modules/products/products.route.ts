import {Router} from 'express'
import { optionalAuthenticateToken } from '../../middleware/optionalAuthenticateToken'
import { getAllProductsController, getProductController } from './products.controller'

const router = Router()

router.get('/all', optionalAuthenticateToken, getAllProductsController)

router.get('/:id', optionalAuthenticateToken, getProductController)

export default router