import { Router } from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  toggleWishlist,
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect); // cart is always per-logged-in-user

router.get('/', getCart);
router.post('/', addToCart);
router.post('/wishlist/:productId', toggleWishlist);
router.put('/:itemId', updateCartItem);
router.delete('/:itemId', removeCartItem);
export default router;
