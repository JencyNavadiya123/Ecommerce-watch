import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { loadProductsFromApi } from './data/products';
import './index.css';

const mount = () => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
};

// Load products from the PHP API first (falls back to bundled data on failure),
// then render — so the first paint already shows the database catalogue.
loadProductsFromApi().finally(mount);
