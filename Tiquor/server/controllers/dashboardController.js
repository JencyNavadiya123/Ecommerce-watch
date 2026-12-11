import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/admin/dashboard
export const dashboard = asyncHandler(async (req, res) => {
  const paidMatch = { orderStatus: { $ne: 'cancelled' } };

  const [totalCustomers, totalProducts, totalOrders, salesAgg, recentOrders, lowStock] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.countDocuments(),
    Order.aggregate([{ $match: paidMatch }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.find().populate('user', 'fullName email').sort({ createdAt: -1 }).limit(8),
    Product.find({ stock: { $lte: 5 } }).select('name brand stock').sort({ stock: 1 }).limit(10),
  ]);

  // Revenue for the last 7 days (for a simple chart).
  const since = new Date();
  since.setDate(since.getDate() - 6);
  since.setHours(0, 0, 0, 0);
  const salesByDay = await Order.aggregate([
    { $match: { ...paidMatch, createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.json({
    totals: {
      sales: salesAgg[0]?.total || 0,
      orders: totalOrders,
      customers: totalCustomers,
      products: totalProducts,
    },
    recentOrders,
    lowStock,
    salesByDay,
  });
});

// GET /api/admin/customers
export const listCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).sort({ createdAt: -1 }).lean();
  // Attach each customer's wishlist (liked products) count from their cart doc.
  const carts = await Cart.find({}, 'user wishlist').lean();
  const countByUser = Object.fromEntries(carts.map((c) => [String(c.user), (c.wishlist || []).length]));
  res.json(customers.map((c) => ({ ...c, wishlistCount: countByUser[String(c._id)] || 0 })));
});

// GET /api/admin/customers/:id  (profile + their orders + liked products)
export const getCustomer = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id);
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  const [orders, cart] = await Promise.all([
    Order.find({ user: customer._id }).sort({ createdAt: -1 }),
    Cart.findOne({ user: customer._id }).populate('wishlist', 'name brand price image slug'),
  ]);
  res.json({ customer, orders, wishlist: cart?.wishlist || [] });
});

// PUT /api/admin/customers/:id/status  { status: active|disabled }
export const setCustomerStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!user) return res.status(404).json({ message: 'Customer not found' });
  res.json(user);
});

// GET /api/admin/products  (all, including drafts)
export const adminListProducts = asyncHandler(async (req, res) => {
  const products = await Product.find().populate('category', 'name').sort({ createdAt: -1 });
  res.json(products);
});

// GET /api/admin/orders  (all, filter by ?status=)
export const adminListOrders = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { orderStatus: req.query.status } : {};
  const orders = await Order.find(filter).populate('user', 'fullName email').sort({ createdAt: -1 });
  res.json(orders);
});

// PUT /api/admin/orders/:id  { orderStatus?, paymentStatus?, tracking? }
export const adminUpdateOrder = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, tracking } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (orderStatus) order.orderStatus = orderStatus;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (tracking) order.tracking = { ...order.tracking?.toObject?.(), ...tracking };
  await order.save();
  res.json(order);
});
