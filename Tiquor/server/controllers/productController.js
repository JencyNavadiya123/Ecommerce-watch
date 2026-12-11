import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { asyncHandler } from '../middleware/error.js';

// Shape a DB product like the objects in src/data/products.js so the React
// theme's decorate() keeps working unchanged (image stays a bare filename).
function toPublic(p) {
  return {
    _id: p._id,
    brand: p.brand,
    name: p.name,
    type: p.type,
    mrp: p.mrp,
    price: p.price,
    image: p.image, // filename only; the app builds the path
    gender: p.gender,
    description: p.description,
    stock: p.stock,
    featured: p.featured,
    newArrival: p.newArrival,
    slug: p.slug,
    ratingAverage: p.ratingAverage,
    ratingCount: p.ratingCount,
    // Category is populated to { name, slug } so the storefront can group
    // products into collections. Null when the product has no category.
    category: p.category && p.category.slug
      ? { _id: p.category._id, name: p.category.name, slug: p.category.slug }
      : (p.category || null),
    ...(p.credit ? { credit: p.credit } : {}),
  };
}

// GET /api/products
// Supports ?brand= &gender= &search= &min= &max= &featured= &newArrival=
//          &sort=newest|price-asc|price-desc &page= &limit= &slug=
export const listProducts = asyncHandler(async (req, res) => {
  const { brand, gender, search, min, max, featured, newArrival, slug, sort, category } = req.query;

  const filter = { status: 'published' };
  if (brand) filter.brand = brand;
  if (gender) filter.gender = gender;
  if (slug) filter.slug = slug;
  // Filter by category id, or by slug (resolved to its id).
  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) filter.category = category;
    else {
      const cat = await Category.findOne({ slug: category }).select('_id').lean();
      filter.category = cat ? cat._id : null; // unknown slug → no matches
    }
  }
  if (featured === 'true') filter.featured = true;
  if (newArrival === 'true') filter.newArrival = true;
  if (min || max) {
    filter.price = {};
    if (min) filter.price.$gte = Number(min);
    if (max) filter.price.$lte = Number(max);
  }
  if (search) filter.$text = { $search: search };

  const sortMap = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
  };
  const sortBy = sortMap[sort] || { createdAt: -1 };

  // Pagination is optional: without ?page/?limit we return the whole catalogue
  // (the theme loads all products once at startup).
  const page = Number(req.query.page) || 0;
  const limit = Number(req.query.limit) || 0;

  let query = Product.find(filter).sort(sortBy).populate('category', 'name slug');
  if (page && limit) query = query.skip((page - 1) * limit).limit(limit);

  const [items, total] = await Promise.all([query.lean(), Product.countDocuments(filter)]);
  const rows = items.map(toPublic);

  // When no pagination was requested, return a bare array (what the theme expects).
  if (!page || !limit) return res.json(rows);
  res.json({ products: rows, total, page, pages: Math.ceil(total / limit) });
});

// GET /api/products/slug/:slug
export const getProductBySlug = asyncHandler(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, status: 'published' }).populate('category', 'name slug').lean();
  if (!p) return res.status(404).json({ message: 'Product not found' });
  res.json(toPublic(p));
});

// GET /api/products/:id
export const getProductById = asyncHandler(async (req, res) => {
  const p = await Product.findById(req.params.id).populate('category', 'name slug').lean();
  if (!p) return res.status(404).json({ message: 'Product not found' });
  res.json(toPublic(p));
});

// ---- Admin ----

// POST /api/products
export const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json(product);
});

// PUT /api/products/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  Object.assign(product, req.body);
  await product.save(); // save() so slug/image hooks run
  res.json(product);
});

// DELETE /api/products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ message: 'Product not found' });
  res.json({ message: 'Product deleted' });
});
