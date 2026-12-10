import { useEffect, useState } from 'react';
import CommonLayout from './components/common/CommonLayout';
import { AuthProvider } from './context/AuthContext';
import { ShopProvider } from './context/ShopContext';
import { loadProductsFromApi } from './data/products';
import Route from './routes/route';

// How often (ms) to quietly re-pull the catalogue from the API while a tab is open.
const REFRESH_INTERVAL = 30000;

function App() {
  // Bumping this re-renders the whole tree, so every page re-reads the shared
  // `products` array after loadProductsFromApi() has swapped in fresh data.
  const [, setVersion] = useState(0);

  useEffect(() => {
    let alive = true;
    const refresh = () =>
      loadProductsFromApi().then(() => {
        if (alive) setVersion((v) => v + 1);
      });

    // Re-fetch when the shopper comes back to the tab or focuses the window,
    // and on a slow interval — so admin edits show up without a manual reload.
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    const timer = setInterval(refresh, REFRESH_INTERVAL);

    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
      clearInterval(timer);
    };
  }, []);

  return (
    <AuthProvider>
      <ShopProvider>
        <CommonLayout>
          <Route />
        </CommonLayout>
      </ShopProvider>
    </AuthProvider>
  );
}

export default App;
