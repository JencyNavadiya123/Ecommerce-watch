import Category from '../models/Category.js';
import { asyncHandler } from '../middleware/error.js';

// GET /api/categories  (public — active only unless admin asks for all)
export const listCategories = asyncHandler(async (req, res) => {
  const filter = req.query.all === 'true' && req.user?.role === 'admin' ? {} : { status: 'active' };
  const categories = await Category.find(filter).sort({ name: 1 }).lean();
  res.json(categories);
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
