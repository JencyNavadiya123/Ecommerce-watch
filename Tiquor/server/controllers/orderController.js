import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import { asyncHandler } from '../middleware/error.js';

// POST /api/orders
// Body: { items?: [{productId,size,color,quantity}], shippingAddress, paymentMethod, couponCode? }
// If items are omitted, the user's saved cart is used.
export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = 'cod', couponCode = '' } = req.body;
  if (!shippingAddress) return res.status(400).json({ message: 'Shipping address is required' });

  // Resolve the lines to order.
  let requested = req.body.items;
  if (!requested || requested.length === 0) {
    const cart = await Cart.findOne({ user: req.user._id });
    requested = (cart?.items || []).map((i) => ({
      productId: i.product,
      size: i.size,
      color: i.color,
      quantity: i.quantity,
    }));
  }
  if (!requested.length) return res.status(400).json({ message: 'No items to order' });

  // Price every line from the LIVE product (never trust client prices).
  const lines = [];
  let subtotal = 0;
  for (const r of requested) {
    const product = await Product.findById(r.productId);
    if (!product || product.status !== 'published') {
      return res.status(400).json({ message: `Product unavailable: ${r.productId}` });
    }
    const qty = Number(r.quantity) || 1;
    if (product.stock < qty) {
      return res.status(400).json({ message: `Out of stock: ${product.name}` });
    }
    subtotal += product.price * qty;
    lines.push({
      product: product._id,
      name: product.name,
      brand: product.brand,
      image: product.image,
      size: r.size || '',
      color: r.color || '',
      quantity: qty,
      price: product.price,
    });
  }

  // Coupon (validated on the server).
  let discount = 0;
  let appliedCode = '';
  if (couponCode) {
    const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
    if (!coupon) return res.status(400).json({ message: 'Invalid coupon code' });
    const result = coupon.evaluate(subtotal);
    if (!result.valid) return res.status(400).json({ message: result.reason });
    discount = result.discount;
    appliedCode = coupon.code;
  }

  const shippingCharge = subtotal - discount >= 5000 ? 0 : 199;
  const total = Math.max(0, subtotal - discount + shippingCharge);

  // Decrement stock atomically, line by line. Each update only succeeds if the
  // product still has enough stock, so concurrent orders can't oversell.
  const decremented = [];
  for (const line of lines) {
    const ok = await Product.findOneAndUpdate(
      { _id: line.product, stock: { $gte: line.quantity } },
      { $inc: { stock: -line.quantity } }
    );
    if (!ok) {
      // Roll back everything we already decremented.
      for (const d of decremented) {
        await Product.findByIdAndUpdate(d.product, { $inc: { stock: d.quantity } });
      }
      return res.status(409).json({ message: `Stock changed, please retry: ${line.name}` });
    }
    decremented.push(line);
  }

  let order;
  try {
    order = await Order.create({
      user: req.user._id,
      items: lines,
      shippingAddress,
      subtotal,
      discount,
      couponCode: appliedCode,
      shippingCharge,
      total,
      paymentMethod,
      paymentStatus: 'pending',
      orderStatus: 'pending',
    });
  } catch (err) {
    // Creating the order failed — give the stock back.
    for (const d of decremented) {
      await Product.findByIdAndUpdate(d.product, { $inc: { stock: d.quantity } });
    }
    throw err;
  }

  if (appliedCode) await Coupon.updateOne({ code: appliedCode }, { $inc: { usedCount: 1 } });
  await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });

  res.status(201).json(order);
});

// GET /api/orders/my-orders
export const myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// GET /api/orders/:id  (owner or admin)
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'fullName email');
  if (!order) return res.status(404).json({ message: 'Order not found' });
  const isOwner = order.user._id.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not allowed' });
  }
  res.json(order);
});

// PUT /api/orders/:id/cancel  (owner, only while pending/processing)
export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (!order.user.equals(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not allowed' });
  }
  if (!['pending', 'processing'].includes(order.orderStatus)) {
    return res.status(400).json({ message: 'This order can no longer be cancelled' });
  }
  for (const line of order.items) {
    await Product.findByIdAndUpdate(line.product, { $inc: { stock: line.quantity } });
  }
  order.orderStatus = 'cancelled';
  await order.save();
  res.json(order);
});
