// Dynamic, admin-managed collections (MongoDB categories). Products already
// carry their populated category ({ name, slug }) from the API, so a collection's
// products are just the loaded catalogue filtered by category slug.
import { products } from './products';
import { api } from '../utils/api';
import { SITE } from '../config/site';

// Resolve a category image: admin uploads store a full URL or '/uploads/..';
// bare names fall back to the product image folder.
export const resolveCollectionImage = (image) => {
  if (!image) return '';
  if (/^https?:\/\//.test(image) || image.startsWith('/')) return image;
  return `${SITE.productImagePath}/${/\.\w+$/.test(image) ? image : `${image}.png`}`;
};

// Products belonging to one collection (by category slug), in catalogue order.
export const productsInCollection = (slug) =>
  slug ? products.filter((p) => p.category?.slug === slug) : [];

// Fetch active collections from the API (each carries productCount). Returns []
// when no API is configured or the request fails, so the storefront still runs.
export async function fetchCollections() {
  if (!api.enabled) return [];
  try {
    const rows = await api.get('/categories');
    return Array.isArray(rows) ? rows.filter((c) => c.status !== 'inactive') : [];
  } catch {
    return [];
  }
}
