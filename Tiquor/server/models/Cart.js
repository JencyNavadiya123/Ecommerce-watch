import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    size: { type: String, default: '' },
    color: { type: String, default: '' },
    quantity: { type: Number, default: 1, min: 1 },
    // Snapshot of the price when added; totals are still recomputed from the live
    // product on checkout so a stale cart can never set the final price.
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true, timestamps: true }
);

const cartSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: [cartItemSchema],
    // Wishlist persisted for logged-in customers (array of product ids).
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  },
  { timestamps: true }
);

export default mongoose.model('Cart', cartSchema);
