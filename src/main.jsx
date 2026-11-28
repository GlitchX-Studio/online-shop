import { sellerRoutes } from './seller/Routes';
import { publicInventory } from './seller/market';
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { cleanCart } from './catalog';
import Home from './Home';
import Browse from './Browse';
import Product from './Product';
import Cart from './Cart';
import { MissingPage } from './components';
import { activeBuyer } from './buyer/model';
import { BuyerProvider, useStore } from './buyer/Store';
import { buyerRoutes } from './buyer/Routes';
import './styles.css';
import './buyer/buyer.css';

function App() {
  const {db, buyer, update, warning} = useStore();
  const cart = cleanCart(buyer ? buyer.cart : db.guest, publicInventory(db));
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0,0); }, [pathname]);
  function setQuantity(id, quantity) {
    update(draft => {
      const account = activeBuyer(draft);
      const basket = cleanCart({ ...(account ? account.cart : draft.guest), [id]:quantity }, publicInventory(draft));
      if (account) account.cart = basket;
      else draft.guest = basket;
    });
  }
  const units = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top"><div className="shell bar">
      <Link className="brand" to="/"><img src="/brand.webp" alt="" />glitchx-studio</Link>
      <nav aria-label="Main navigation"><NavLink end to="/">Home</NavLink><NavLink to="/catalog">Catalog</NavLink><NavLink to={buyer ? '/account' : '/login'}>{buyer ? 'Account' : 'Sign in'}</NavLink><NavLink className="cart-link" to="/cart">Cart ({units})</NavLink></nav>
    </div></header>
    <main id="main" className="shell">{warning && <p role="status">{warning}</p>}
      <Routes><Route path="/" element={<Home />} /><Route path="/catalog" element={<Browse />} />
        <Route path="/shops/:slug" element={<Browse shopView />} />
        <Route path="/products/:id" element={<Product key={pathname} cart={cart} setQuantity={setQuantity} />} />
        <Route path="/cart" element={<Cart cart={cart} setQuantity={setQuantity} />} />
        {buyerRoutes()}
        {sellerRoutes()}
        <Route path="*" element={<MissingPage />} /></Routes>
    </main><footer><div className="shell"><Link className="brand" to="/">glitchx-studio</Link><Link to="/seller/dashboard">Seller center</Link><Link to="/catalog">Browse catalog ↗</Link></div></footer>
  </>;
}

createRoot(document.getElementById('root')).render(<BrowserRouter><BuyerProvider><App /></BuyerProvider></BrowserRouter>);
