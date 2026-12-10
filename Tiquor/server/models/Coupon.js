import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    discountType: { type: String, enum: ['percentage', 'fixed'], default: 'percentage' },
    discountValue: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, default: 0, min: 0 }, // 0 = no cap
    expiresAt: { type: Date },
    usageLimit: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Returns { valid, reason?, discount } for a given order subtotal.
couponSchema.methods.evaluate = function evaluate(subtotal) {
  if (!this.active) return { valid: false, reason: 'Coupon is not active' };
  if (this.expiresAt && this.expiresAt < new Date()) return { valid: false, reason: 'Coupon has expired' };
  if (this.usageLimit > 0 && this.usedCount >= this.usageLimit) return { valid: false, reason: 'Coupon usage limit reached' };
  if (subtotal < this.minOrderAmount) {
    return { valid: false, reason: `Minimum order amount is ${this.minOrderAmount}` };
  }
  let discount =
    this.discountType === 'percentage' ? (subtotal * this.discountValue) / 100 : this.discountValue;
  if (this.maxDiscount > 0) discount = Math.min(discount, this.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { valid: true, discount: Math.round(discount) };
};

export default mongoose.model('Coupon', couponSchema);
