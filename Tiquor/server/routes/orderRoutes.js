import { Router } from 'express';
import { createOrder, myOrders, getOrder, cancelOrder } from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', createOrder);
router.get('/my-orders', myOrders);
router.get('/:id', getOrder);
router.put('/:id/cancel', cancelOrder);
export default router;
