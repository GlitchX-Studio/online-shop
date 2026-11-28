import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { cartKey, cleanCart } from './catalog';
import Home from './Home';
import Browse from './Browse';
import Product from './Product';
import Cart from './Cart';
import { MissingPage } from './components';
import './styles.css';

function readGuestCart() {
  try { return cleanCart(JSON.parse(localStorage.getItem(cartKey))); }
  catch { return {}; }
}

function App() {
  const [cart, setCart] = useState(readGuestCart);
  const [storageWarning, warn] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0,0); }, [pathname]);
  useEffect(() => {
    try { localStorage.setItem(cartKey, JSON.stringify(cart)); }
    catch { warn(true); }
  }, [cart]);

  function setQuantity(id, quantity) {
    setCart(current => cleanCart({ ...current, [id]: quantity }));
  }
  const units = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><div className="shell bar">
      <Link className="brand" to="/"><img src="/brand.webp" alt="" />glitchx-studio</Link>
      <nav aria-label="Main navigation"><NavLink end to="/">Home</NavLink><NavLink to="/catalog">Catalog</NavLink><NavLink className="cart-link" to="/cart">Cart ({units})</NavLink></nav>
    </div></header>
    <main id="main" className="shell">{storageWarning && <p role="status">Your browser can keep this cart only until the page closes.</p>}
      <Routes><Route path="/" element={<Home />} /><Route path="/catalog" element={<Browse />} />
        <Route path="/shops/:slug" element={<Browse shopView />} />
        <Route path="/products/:id" element={<Product key={pathname} cart={cart} setQuantity={setQuantity} />} />
        <Route path="/cart" element={<Cart cart={cart} setQuantity={setQuantity} />} />
        <Route path="*" element={<MissingPage />} /></Routes>
    </main><footer><div className="shell"><Link className="brand" to="/">glitchx-studio</Link><Link to="/catalog">Browse catalog ↗</Link></div></footer>
  </>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
