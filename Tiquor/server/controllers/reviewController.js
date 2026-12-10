import Review from '../models/Review.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/reviews/product/:productId  (public — approved only)
export const listProductReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: req.params.productId, status: 'approved' })
    .populate('user', 'fullName')
    .sort({ createdAt: -1 });
  res.json(reviews);
});

// POST /api/reviews  { productId, rating, description }  (customer)
export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, description = '' } = req.body;
  if (!productId || !rating) return res.status(400).json({ message: 'Product and rating are required' });

  const existing = await Review.findOne({ user: req.user._id, product: productId });
  if (existing) return res.status(409).json({ message: 'You already reviewed this product' });

  const review = await Review.create({ user: req.user._id, product: productId, rating, description });
  res.status(201).json(review);
});

// ---- Admin moderation ----
export const listAllReviews = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const reviews = await Review.find(filter)
    .populate('user', 'fullName email')
    .populate('product', 'name')
    .sort({ createdAt: -1 });
  res.json(reviews);
});

export const setReviewStatus = asyncHandler(async (req, res) => {
  const { status } = req.body; // approved | rejected | pending
  const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!review) return res.status(404).json({ message: 'Review not found' });
  await Review.recalcProductRating(review.product);
  res.json(review);
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found' });
  await Review.recalcProductRating(review.product);
  res.json({ message: 'Review deleted' });
});
