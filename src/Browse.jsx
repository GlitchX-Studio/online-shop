import { useStore } from './buyer/Store';
import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MissingPage, ProductGrid } from './components';

const pageSize = 4;

export default function Browse({ shopView = false }) {
  const { products, shops } = useStore();
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const shop = shopView && Object.hasOwn(shops, slug) ? shops[slug] : null;
  if (shopView && !shop) return <MissingPage />;
  const inventory = products.filter(item => !item.parent && (!shop || item.shop === slug));
  const query = params.get('q') || '';
  const category = params.get('category') || '';
  const max = params.get('max') || '';
  const sort = params.get('sort') || 'featured';
  const result = inventory.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase())
    && (!category || item.category === category) && (!max || item.price <= Number(max) * 100));
  if (sort === 'low') result.sort((a,b) => a.price - b.price);
  if (sort === 'high') result.sort((a,b) => b.price - a.price);
  const pages = Math.max(1, Math.ceil(result.length / pageSize));
  const page = Math.max(1, Math.min(pages, parseInt(params.get('page'), 10) || 1));
  function change(key, value) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'q' || key === 'max' });
  }
  return <>
    {shop ? <header className="shop-banner">{shop.banner && <img className="shop-cover" src={shop.banner} alt=""/>}<div><p className="eyebrow">SHOP · {shop.city}</p><h1>{shop.name}</h1><p>{shop.description}</p></div>{shop.logo ? <img className="shop-logo" src={shop.logo} alt=""/> : <b aria-hidden="true">{shop.initials}</b>}</header>
      : <header><Link className="crumb" to="/">Home /</Link><h1>Marketplace catalog</h1></header>}
    <form className="filters" onSubmit={event => event.preventDefault()}>
      <label>Search<input type="search" value={query} placeholder={shop ? 'Search this shop' : 'Search products'} onChange={e => change('q',e.target.value)} /></label>
      <label>Category<select value={category} onChange={e => change('category',e.target.value)}><option value="">All categories</option>{[...new Set(inventory.map(item => item.category))].map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Max price (PKR)<input type="number" min="0" placeholder="Any price" value={max} onChange={e => change('max',e.target.value)} /></label>
      <label>Sort by<select value={sort} onChange={e => change('sort',e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
    </form>
    <div className="section-heading"><p aria-live="polite">{result.length} products</p>{params.size > 0 && <button onClick={() => setParams({})}>Reset filters</button>}</div>
    {result.length ? <ProductGrid items={result.slice((page-1)*pageSize,page*pageSize)} /> : <p>No products match your filters.</p>}
    {pages > 1 && <nav className="pagination" aria-label="Catalog pages">{Array.from({length: pages}, (_,index) =>
      <button key={index} aria-current={page === index+1 ? 'page' : undefined} onClick={() => change('page',String(index+1))}>{index+1}</button>)}</nav>}
  </>;
}
