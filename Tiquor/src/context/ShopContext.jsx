import { createContext, useContext, useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';
import { products } from '../data/products';
import { slugify } from '../utils/slugify';

const ShopContext = createContext(null);

// Map helpers between the theme's slug id and MongoDB _id.
const bySlug = (slug) => products.find((p) => p.id === slug);
const slugOfDoc = (doc) => {
  if (!doc) return undefined;
  const found = products.find((p) => p._id === doc._id);
  return found?.id || (doc.name ? slugify(doc.name) : undefined);
};

const toggleLocal = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

// Bag + wishlist, backed by the API for a logged-in shopper. The public shape
// (bag/wishlist as arrays of slug ids, addToBag(id), etc.) is unchanged, so every
// existing component keeps working — persistence to MongoDB happens underneath.
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const synced = api.enabled && Boolean(user);

  const [bag, setBag] = useState([]); // slug ids, repeated per quantity
  const [wishlist, setWishlist] = useState([]); // slug ids
  const [detail, setDetail] = useState([]); // [{ slug, itemId, quantity, price, mongoId }]
  const itemsRef = useRef({}); // slug -> { itemId, quantity, price, mongoId }

  // Turn a server cart into our local state.
  const applyCart = useCallback((cart) => {
    const map = {};
    const nextBag = [];
    (cart.items || []).forEach((item) => {
      const slug = slugOfDoc(item.product);
      if (!slug) return;
      map[slug] = { itemId: item._id, quantity: item.quantity, price: item.price, mongoId: item.product._id };
      for (let i = 0; i < item.quantity; i += 1) nextBag.push(slug);
    });
    itemsRef.current = map;
    setBag(nextBag);
    setDetail(Object.entries(map).map(([slug, v]) => ({ slug, ...v })));
    setWishlist((cart.wishlist || []).map(slugOfDoc).filter(Boolean));
  }, []);

  // Load the saved cart when the shopper signs in; clear it on sign out.
  useEffect(() => {
    if (!synced) { setBag([]); setWishlist([]); setDetail([]); itemsRef.current = {}; return; }
    api.get('/cart').then(applyCart).catch(() => { /* keep empty */ });
  }, [synced, applyCart]);

  const addToBag = useCallback((slug) => {
    const product = bySlug(slug);
    setBag((cur) => [...cur, slug]); // optimistic
    if (synced && product?._id) {
      api.post('/cart', { productId: product._id, quantity: 1 }).then(applyCart).catch(() => {});
    }
  }, [synced, applyCart]);

  const removeFromBag = useCallback((slug) => {
    setBag((cur) => { const i = cur.indexOf(slug); return i === -1 ? cur : [...cur.slice(0, i), ...cur.slice(i + 1)]; });
    const entry = itemsRef.current[slug];
    if (synced && entry) {
      const req = entry.quantity > 1
        ? api.put(`/cart/${entry.itemId}`, { quantity: entry.quantity - 1 })
        : api.del(`/cart/${entry.itemId}`);
      req.then(applyCart).catch(() => {});
    }
  }, [synced, applyCart]);

  const toggleWishlist = useCallback((slug) => {
    const product = bySlug(slug);
    setWishlist((cur) => toggleLocal(cur, slug)); // optimistic
    if (synced && product?._id) {
      api.post(`/cart/wishlist/${product._id}`).then(applyCart).catch(() => {});
    }
  }, [synced, applyCart]);

  // Place an order from the saved cart. Returns the created order.
  const checkout = useCallback(async ({ shippingAddress, couponCode = '', paymentMethod = 'cod' }) => {
    const order = await api.post('/orders', { shippingAddress, couponCode, paymentMethod });
    setBag([]); setDetail([]); itemsRef.current = {};
    return order;
  }, []);

  const refreshCart = useCallback(() => {
    if (synced) api.get('/cart').then(applyCart).catch(() => {});
  }, [synced, applyCart]);

  const subtotal = useMemo(
    () => detail.reduce((sum, d) => sum + d.price * d.quantity, 0),
    [detail]
  );

  const value = useMemo(() => ({
    bag,
    wishlist,
    detail,
    subtotal,
    addToBag,
    removeFromBag,
    toggleWishlist,
    isInBag: (slug) => bag.includes(slug),
    isWishlisted: (slug) => wishlist.includes(slug),
    checkout,
    refreshCart,
  }), [bag, wishlist, detail, subtotal, addToBag, removeFromBag, toggleWishlist, checkout, refreshCart]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error('useShop must be used inside <ShopProvider>');
  return context;
}
