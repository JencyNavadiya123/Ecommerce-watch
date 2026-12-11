// Hash links look like "#new?brand=timex&gender=men" or "#brands?brand=timex".
export const SHOP_PATH = '#new';
export const BRANDS_PATH = '#brands';
export const ABOUT_PATH = '#about';
// Service pages (components/Service.jsx, copy in data/service.js).
export const SHIPPING_PATH = '#shipping';
export const CARE_PATH = '#care';
export const WARRANTY_PATH = '#warranty';
export const CONTACT_PATH = '#contact';
// Account: sign in / register (components/Account.jsx).
export const LOGIN_PATH = '#login';
// Admin control panel (admin/AdminPanel.jsx) — admin role only.
export const ADMIN_PATH = '#admin';
// Checkout + order history (components/Checkout.jsx, Orders.jsx).
export const CHECKOUT_PATH = '#checkout';
export const ORDERS_PATH = '#orders';

export const parseHash = (hash = window.location.hash) => {
  const [path, query = ''] = hash.split('?');
  return { path, params: new URLSearchParams(query) };
};

const buildLink = (path, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
};

// shopLink({ brand: 'timex' }) -> "#new?brand=timex"
export const shopLink = (params) => buildLink(SHOP_PATH, params);

// brandLink('timex') -> "#brands?brand=timex"; brandLink() -> "#brands"
export const brandLink = (slug) => buildLink(BRANDS_PATH, slug ? { brand: slug } : {});

// categoryLink('chronographs') -> "#watches?category=chronographs"
export const CATEGORY_PATH = '#watches';
export const categoryLink = (slug) => buildLink(CATEGORY_PATH, { category: slug });

// Dynamic, admin-managed collections (backed by MongoDB categories).
// collectionLink('wedding') -> "#collection?slug=wedding"; collectionLink() -> "#collection"
export const COLLECTION_PATH = '#collection';
export const collectionLink = (slug) => buildLink(COLLECTION_PATH, slug ? { slug } : {});
