import React, { useState } from 'react';
import { Link, Navigate, NavLink, Outlet } from 'react-router-dom';
import { useStore } from '../buyer/Store';
import { Field, Notice } from '../buyer/UI';
import { formatPrice } from '../catalog';
import { applicant, imageUrl, ownListings, sellerOrders, updateStorefront } from './market';

export function Workspace() {
  const { db, buyer } = useStore();
  if (!buyer) return <Navigate replace to="/seller/login" />;
  const app = applicant(db);
  if (!app) return <Navigate replace to="/seller/apply" />;
  if (app.status !== 'Approved') return <Navigate replace to="/seller/status" />;
  return (
    <>
      <div className="section-heading">
        <strong>{db.market.shops[app.slug].name}</strong>
        <Link to="/seller/login">Switch seller</Link>
      </div>
      <nav className="account-tabs" aria-label="Seller workspace">
        {Object.entries({
          dashboard: 'Dashboard',
          storefront: 'Storefront',
          products: 'Products',
          orders: 'Orders',
        }).map(([path, label]) => (
          <NavLink key={path} to={'/seller/' + path}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet key={app.owner} />
    </>
  );
}
export function Dashboard() {
  const { db } = useStore();
  const orders = sellerOrders(db);
  const listings = ownListings(db);
  const paid = orders.filter((o) => o.payment === 'Paid');
  const units = paid.flatMap((o) => o.shipment.lines).reduce((n, line) => n + line.quantity, 0);
  const lowStock = listings
    .filter((p) => p.state === 'Published')
    .flatMap((p) => [
      p,
      ...p.variants.map((v) => ({ ...v, name: p.name + ' · ' + v.label, id: p.id })),
    ])
    .filter((p) => p.stock <= 5);
  const metrics = {
    'Paid sales': formatPrice(paid.reduce((n, o) => n + o.goods, 0)),
    Refunds: formatPrice(
      orders.filter((o) => o.payment === 'Refunded').reduce((n, o) => n + o.goods, 0)
    ),
    'Units sold': units,
    Orders: orders.length,
  };
  return (
    <>
      <h1>Seller dashboard</h1>
      <div className="seller-metrics">
        {Object.entries(metrics).map(([label, value]) => (
          <div className="panel" key={label}>
            <small>{label}</small>
            <h2>{value}</h2>
          </div>
        ))}
      </div>
      <section className="panel">
        <div className="section-heading">
          <h2>Low stock</h2>
          <Link to="/seller/products">Manage products →</Link>
        </div>
        {lowStock.length ? (
          lowStock.map((p, i) => (
            <div className="order-line" key={i}>
              <Link to={'/seller/products/' + p.id}>{p.name}</Link>
              <strong>{p.stock} left</strong>
            </div>
          ))
        ) : (
          <p>All published products have more than five units available.</p>
        )}
      </section>
      <section className="panel">
        <h2>Latest orders</h2>
        {paid.slice(0, 4).map((o) => (
          <p key={o.id}>
            <Link to={'/seller/orders/' + o.id}>
              {o.id.slice(0, 11).toUpperCase()} · {o.shipment.status}
            </Link>
          </p>
        ))}
        {!paid.length && <p>Paid purchases from your shop appear here.</p>}
      </section>
    </>
  );
}
export function StorefrontEditor() {
  const { db, update } = useStore();
  const { slug } = applicant(db);
  const [fields, setFields] = useState({ ...db.market.shops[slug] });
  const [preview, setPreview] = useState(null);
  const [notice, setNotice] = useState('');
  function handle(event) {
    event.preventDefault();
    try {
      if (event.nativeEvent.submitter?.value === 'preview')
        setPreview({ ...fields, logo: imageUrl(fields.logo), banner: imageUrl(fields.banner) });
      else {
        update((d) => updateStorefront(d, fields));
        setPreview(null);
        setNotice('Storefront saved.');
      }
    } catch (e) {
      setNotice(e.message);
    }
  }
  return (
    <>
      <h1>Storefront editor</h1>
      <div className="buyer-columns">
        <form className="panel buyer-form" onSubmit={handle}>
          {Object.entries({
            name: 'Shop name',
            city: 'City',
            description: 'Description',
            logo: 'Logo URL',
            banner: 'Banner URL',
          }).map(([k, label]) => (
            <Field
              key={k}
              title={label}
              required={!['logo', 'banner'].includes(k)}
              type={['logo', 'banner'].includes(k) ? 'url' : 'text'}
              value={fields[k] || ''}
              onChange={(e) => setFields({ ...fields, [k]: e.target.value })}
            />
          ))}
          <div className="buyer-links">
            <button className="button">Save storefront</button>
            <button value="preview">Preview changes</button>
          </div>
          <Notice>{notice}</Notice>
        </form>
        <aside>
          <h2>{preview ? 'Shop preview' : 'Public storefront'}</h2>
          {preview && (
            <>
              {preview.banner && <img src={preview.banner} alt="Store banner" />}
              {preview.logo && <img className="shop-logo" src={preview.logo} alt="Shop logo" />}
              <h3>{preview.name}</h3>
              <small>{preview.city}</small>
              <p>{preview.description}</p>
            </>
          )}
          <Link to={'/shops/' + slug}>Visit live shop →</Link>
        </aside>
      </div>
    </>
  );
}
