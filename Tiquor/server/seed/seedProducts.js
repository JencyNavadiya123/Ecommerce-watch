// Imports the theme's 127 bundled products into MongoDB. Run: npm run seed:products
// Idempotent: upserts by slug, so re-running updates instead of duplicating.
import 'dotenv/config';
import path from 'path';
import mongoose from 'mongoose';
import slugify from 'slugify';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';

// The theme's own catalogue is the single source of truth for the import.
// It is bundled from src/data/products.js by the `pretest`/seed step (esbuild)
// into _theme-products.mjs so Node can load it despite the theme's
// extensionless (Vite-style) imports.
import { products as themeProducts } from './_theme-products.mjs';

async function run() {
  await connectDB();

  let created = 0;
  let updated = 0;
  let index = 0;
  for (const p of themeProducts) {
    index += 1;
    // The theme decorates image into a full path; store just the filename,
    // which is exactly what the public API hands back to the theme again.
    const image = path.basename(p.image);
    const slug = slugify(p.name, { lower: true, strict: true });

    const doc = {
      name: p.name,
      brand: p.brand,
      type: p.type || '',
      description: p.description || '',
      image,
      images: [image],
      mrp: p.mrp || p.price,
      price: p.price,
      gender: p.gender || 'men',
      stock: 25, // sensible default so the store is orderable out of the box
      newArrival: index <= 12, // first dozen marked as new arrivals
      featured: index <= 6,
      status: 'published',
      ...(p.credit ? { credit: p.credit } : {}),
    };

    const res = await Product.findOneAndUpdate(
      { slug },
      { $set: doc, $setOnInsert: { slug } },
      { upsert: true, new: true, rawResult: true }
    );
    if (res.lastErrorObject?.updatedExisting) updated += 1;
    else created += 1;
  }

  console.log(`[seed] Products imported — created: ${created}, updated: ${updated}, total: ${themeProducts.length}`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
