import mongoose from 'mongoose';
import slugify from 'slugify';

const creditSchema = new mongoose.Schema(
  { author: String, license: String, source: String },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    slug: { type: String, unique: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    // Short "Blue dial · Steel bracelet" line the theme shows under the name.
    type: { type: String, default: '' },
    description: { type: String, default: '' },
    shortDescription: { type: String, default: '' },

    // Image filename(s). The theme builds the real path from SITE.productImagePath,
    // so we keep the first image as `image` for backward compatibility with products.js.
    image: { type: String, default: '' },
    images: [{ type: String }],

    mrp: { type: Number, default: 0, min: 0 },
    price: { type: Number, required: true, min: 0 },
    sku: { type: String, trim: true },

    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    gender: { type: String, enum: ['men', 'women', 'unisex'], default: 'men', index: true },

    stock: { type: Number, default: 0, min: 0 },
    sizes: [{ type: String }],
    colors: [{ type: String }],

    featured: { type: Boolean, default: false },
    newArrival: { type: Boolean, default: false },
    status: { type: String, enum: ['published', 'draft'], default: 'published', index: true },

    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },

    credit: creditSchema,
  },
  { timestamps: true }
);

// Keep slug in sync with the name.
productSchema.pre('validate', function setSlug(next) {
  if (this.name && (this.isModified('name') || !this.slug)) {
    this.slug = slugify(this.name, { lower: true, strict: true });
  }
  if ((!this.images || this.images.length === 0) && this.image) {
    this.images = [this.image];
  }
  if (!this.image && this.images && this.images.length) {
    this.image = this.images[0];
  }
  next();
});

productSchema.index({ name: 'text', brand: 'text', type: 'text', description: 'text' });

export default mongoose.model('Product', productSchema);
