import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/error.js';

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [], wishlist: [] });
  return cart;
}

function populateCart(userId) {
  return Cart.findOne({ user: userId })
    .populate('items.product')
    .populate('wishlist');
}

// GET /api/cart
export const getCart = asyncHandler(async (req, res) => {
  await getOrCreateCart(req.user._id);
  const cart = await populateCart(req.user._id);
  res.json(cart);
});

// POST /api/cart  { productId, size?, color?, quantity? }
export const addToCart = asyncHandler(async (req, res) => {
  const { productId, size = '', color = '', quantity = 1 } = req.body;
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  if (product.stock < quantity) return res.status(400).json({ message: 'Not enough stock' });

  const cart = await getOrCreateCart(req.user._id);
  const existing = cart.items.find(
    (i) => i.product.equals(productId) && i.size === size && i.color === color
  );
  if (existing) {
    existing.quantity += Number(quantity);
    existing.price = product.price;
  } else {
    cart.items.push({ product: productId, size, color, quantity: Number(quantity), price: product.price });
  }
  await cart.save();
  res.status(201).json(await populateCart(req.user._id));
});

// PUT /api/cart/:itemId  { quantity }
export const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) return res.status(404).json({ message: 'Cart item not found' });
  if (quantity <= 0) {
    item.deleteOne();
  } else {
    const product = await Product.findById(item.product);
    if (product && product.stock < quantity) {
      return res.status(400).json({ message: 'Not enough stock' });
    }
    item.quantity = Number(quantity);
  }
  await cart.save();
  res.json(await populateCart(req.user._id));
});

// DELETE /api/cart/:itemId
export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (item) item.deleteOne();
  await cart.save();
  res.json(await populateCart(req.user._id));
});

// --- Wishlist ---

// POST /api/cart/wishlist/:productId  (toggle)
export const toggleWishlist = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const id = req.params.productId;
  const idx = cart.wishlist.findIndex((w) => w.equals(id));
  if (idx === -1) cart.wishlist.push(id);
  else cart.wishlist.splice(idx, 1);
  await cart.save();
  res.json(await populateCart(req.user._id));
});
