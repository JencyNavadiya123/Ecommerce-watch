import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/categories  (public — active only unless admin asks for all)
// Each category carries productCount (published products) for the storefront.
export const listCategories = asyncHandler(async (req, res) => {
  const filter = req.query.all === 'true' && req.user?.role === 'admin' ? {} : { status: 'active' };
  const categories = await Category.find(filter).sort({ name: 1 }).lean();

  const counts = await Product.aggregate([
    { $match: { status: 'published', category: { $ne: null } } },
    { $group: { _id: '$category', n: { $sum: 1 } } },
  ]);
  const countBy = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));

  res.json(categories.map((c) => ({ ...c, productCount: countBy[String(c._id)] || 0 })));
});

// POST /api/categories  (admin)
export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  res.status(201).json(category);
});

// PUT /api/categories/:id  (admin)
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  Object.assign(category, req.body);
  await category.save();
  res.json(category);
});

// DELETE /api/categories/:id  (admin)
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  res.json({ message: 'Category deleted' });
});
