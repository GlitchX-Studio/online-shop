import { useStore } from './buyer/Store';
import React from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from './catalog';

export function ProductCard({ item }) {
  const { shops } = useStore();
  return <article className="card">
    <Link className="card-photo" to={'/products/' + item.id} aria-label={item.name}>
      <img src={item.photo} alt={item.name} loading="lazy" />
    </Link>
    <Link className="shop-link" to={'/shops/' + item.shop}>{shops[item.shop].name}</Link>
    <h3><Link to={'/products/' + item.id}>{item.name}</Link></h3>
    <strong>{formatPrice(item.price)}</strong>
  </article>;
}

export function ProductGrid({ items }) {
  return <div className="product-grid">{items.map(item => <ProductCard key={item.id} item={item} />)}</div>;
}

export function MissingPage() {
  return <section><h1>Page unavailable</h1><Link className="button" to="/catalog">Browse the catalog</Link></section>;
}
