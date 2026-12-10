import { Router } from 'express';
import {
  listProductReviews,
  createReview,
  listAllReviews,
  setReviewStatus,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { adminOnly } from '../middleware/adminOnly.js';

const router = Router();
router.get('/product/:productId', listProductReviews);
router.post('/', protect, createReview);
// Admin moderation
router.get('/', protect, adminOnly, listAllReviews);
router.put('/:id/status', protect, adminOnly, setReviewStatus);
router.delete('/:id', protect, adminOnly, deleteReview);
export default router;
