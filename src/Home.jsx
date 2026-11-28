import React from 'react';
import { Link } from 'react-router-dom';
import { products, shops } from './catalog';
import { ProductGrid } from './components';

export default function Home() {
  const feature = products[0];
  return <>
    <section className="hero">
      <div className="hero-copy"><p className="eyebrow">FEATURED AT PEAK AUDIO PK</p>
        <h1>GlitchX Wireless Headphones</h1>
        <p>Discover over-ear sound for your everyday playlist.</p>
        <Link className="button" to={'/products/' + feature.id}>Shop headphones <span aria-hidden="true">↗</span></Link>
      </div>
      <Link className="hero-photo" to={'/products/' + feature.id} aria-label="View GlitchX Wireless Headphones"><img src={feature.photo} alt="Wireless over-ear headphones" /></Link>
    </section>
    <section><div className="section-heading"><h2>Featured products</h2><Link to="/catalog">View catalog →</Link></div><ProductGrid items={products.slice(0,4)} /></section>
    <section><h2>Explore shops</h2><div className="shops">{Object.entries(shops).map(([slug, shop]) =>
      <Link key={slug} to={'/shops/' + slug}><b>{shop.initials}</b><span><strong>{shop.name}</strong><small>{shop.city}</small></span><span aria-hidden="true">↗</span></Link>
    )}</div></section>
  </>;
}
