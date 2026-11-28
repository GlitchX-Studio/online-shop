import { useStore } from './buyer/Store';
import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice } from './catalog';
import { MissingPage } from './components';

export default function Product({ cart, setQuantity }) {
  const { products, shops } = useStore();
  const { id } = useParams();
  const item = products.find(product => product.id === id);
  const [photo, setPhoto] = useState(0);
  const [quantity, selectQuantity] = useState(1);
  const [notice, setNotice] = useState('');
  if (!item) return <MissingPage />;
  const base = products.find(p=>p.id===(item.parent || id));
  const remaining = item.stock - (cart[id] || 0);
  const amount = Math.min(remaining, quantity);
  function add() {
    if (!amount) return;
    setQuantity(id, (cart[id] || 0) + amount);
    setNotice('Added ' + amount + ' to your cart.');
    selectQuantity(1);
  }
  return <>
    <Link className="crumb" to="/catalog">← Marketplace catalog</Link>
    <section className="detail"><div><img className="detail-photo" src={item.images?.[photo] || item.photo} alt={item.name} />
      {item.images?.length>1 && <div className="buyer-links">{item.images.map((url,i)=><button key={i} onClick={()=>setPhoto(i)}>Photo {i+1}</button>)}</div>}</div>
      <div><p className="eyebrow">{item.category}</p><h1>{item.name}</h1>
        <p className="price">{formatPrice(item.price)}</p><p>{item.description}</p>
        <div className="seller"><span>Sold by <strong>{shops[item.shop].name}</strong></span><Link to={'/shops/' + item.shop}>Visit Shop ↗</Link></div>
        {base?.variants?.length>0 && <div className="buyer-links"><Link to={'/products/'+base.id}>Standard</Link>
          {base.variants.map(v=><Link key={v.id} to={'/products/'+v.id}>{v.label}</Link>)}</div>}
        <p>{item.stock} in stock</p>
        <div className="actions"><label>Quantity<input type="number" min="1" max={remaining} disabled={!remaining} value={amount} onChange={e => selectQuantity(Math.max(1, Math.min(remaining, Math.floor(Number(e.target.value)) || 1)))} /></label>
          <button className="button" disabled={!remaining} onClick={add}>{remaining ? 'Add to cart' : 'All available units in cart'}</button></div>
        <p role="status">{notice}</p>{cart[id] > 0 && <Link to="/cart">View shopping cart →</Link>}
      </div>
    </section>
  </>;
}
