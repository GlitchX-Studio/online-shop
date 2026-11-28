import { useStore } from './buyer/Store';
import React from 'react';
import { Link } from 'react-router-dom';
import { ProductGrid } from './components';

export default function Home() {
  const { products, shops } = useStore();
  const featured = products.filter(item=>!item.parent);
  const feature = featured[0];
  return <>
    {feature && <section className="hero">
      <div className="hero-copy"><p className="eyebrow">FEATURED AT {shops[feature.shop].name.toUpperCase()}</p>
        <h1>{feature.name}</h1>
        <p>{feature.description}</p>
        <Link className="button" to={'/products/' + feature.id}>View product <span aria-hidden="true">↗</span></Link>
      </div>
      <Link className="hero-photo" to={'/products/' + feature.id} aria-label={feature.name}><img src={feature.photo} alt={feature.name} /></Link>
    </section>}
    <section><div className="section-heading"><h2>Featured products</h2><Link to="/catalog">View catalog →</Link></div><ProductGrid items={featured.slice(0,4)} /></section>
    <section><h2>Explore shops</h2><div className="shops">{Object.entries(shops).map(([slug, shop]) =>
      <Link key={slug} to={'/shops/' + slug}><b>{shop.initials}</b><span><strong>{shop.name}</strong><small>{shop.city}</small></span><span aria-hidden="true">↗</span></Link>
    )}</div></section>
  </>;
}
