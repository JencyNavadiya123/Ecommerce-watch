import Coupon from '../models/Coupon.js';
import { asyncHandler } from '../middleware/error.js';

// POST /api/coupons/validate  { code, subtotal }   (customer)
export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body;
  if (!code) return res.status(400).json({ message: 'Coupon code is required' });
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) return res.status(404).json({ message: 'Invalid coupon code' });
  const result = coupon.evaluate(Number(subtotal));
  if (!result.valid) return res.status(400).json({ message: result.reason });
  res.json({ code: coupon.code, discount: result.discount, discountType: coupon.discountType, discountValue: coupon.discountValue });
});

// ---- Admin CRUD ----
export const listCoupons = asyncHandler(async (req, res) => {
  res.json(await Coupon.find().sort({ createdAt: -1 }));
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  res.status(201).json(coupon);
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
  res.json(coupon);
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
  res.json({ message: 'Coupon deleted' });
});
