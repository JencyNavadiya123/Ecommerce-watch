  import About from '../components/About';
import Brands from '../components/Brands';
import Category from '../components/Category';
import Collection from '../components/Collection';
import Home from '../components/Home';
import NewArrival from '../components/NewArrival';
import { useHash } from '../hooks/useHash';
import Service from '../components/Service';
import { SERVICE_PAGES } from '../data/service';
import Account from '../components/Account';
import AdminPanel from '../admin/AdminPanel';
import Checkout from '../components/Checkout';
import MyOrders from '../components/MyOrders';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import { ABOUT_PATH, ADMIN_PATH, BRANDS_PATH, CATEGORY_PATH, CHECKOUT_PATH, COLLECTION_PATH, LOGIN_PATH, ORDERS_PATH, parseHash } from '../utils/hash';

// Hash path -> page. Anything not listed falls back to DEFAULT_PAGE.
const ROUTES = {
  '#home': Home,
  [BRANDS_PATH]: Brands,
  [CATEGORY_PATH]: Category,
  [COLLECTION_PATH]: Collection,
  [ABOUT_PATH]: About,
  [LOGIN_PATH]: Account,
  [ADMIN_PATH]: AdminPanel,
  [CHECKOUT_PATH]: Checkout,
  [ORDERS_PATH]: MyOrders,
  // Shipping, care, warranty and contact share one layout; Service picks the copy from the hash.
  ...Object.fromEntries(SERVICE_PAGES.map((page) => [page.path, Service])),
};
const DEFAULT_PAGE = NewArrival;

// Simple branded splash while we check the session, so the gate doesn't flash.
function AuthSplash() {
  return (
    <section className="bh auth-page" aria-busy="true">
      <div className="auth-shell"><div className="auth-card"><p className="eyebrow">Loading…</p></div></div>
    </section>
  );
}

function Route() {
  const { hash } = useHash();
  const { user, loading } = useAuth();

  // Login gate: until the shopper signs in, the only page is the login screen.
  // (Skipped entirely when no API is configured, so the theme still runs on
  // its bundled data.)
  if (api.enabled) {
    if (loading) return <AuthSplash />;
    if (!user) return <Account />;
  }

  const Page = ROUTES[parseHash(hash).path] || DEFAULT_PAGE;
  return <Page />;
}

export default Route;
                                            