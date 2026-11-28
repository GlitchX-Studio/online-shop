import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { products, shops, formatPrice } from './catalog';
import { MissingPage } from './components';

export default function Product({ cart, setQuantity }) {
  const { id } = useParams();
  const item = products.find(product => product.id === id);
  const [quantity, selectQuantity] = useState(1);
  const [notice, setNotice] = useState('');
  if (!item) return <MissingPage />;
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
    <section className="detail"><img className="detail-photo" src={item.photo} alt={item.name} />
      <div><p className="eyebrow">{item.category}</p><h1>{item.name}</h1>
        <p className="price">{formatPrice(item.price)}</p><p>{item.description}</p>
        <div className="seller"><span>Sold by <strong>{shops[item.shop].name}</strong></span><Link to={'/shops/' + item.shop}>Visit Shop ↗</Link></div>
        <p>{item.stock} in stock</p>
        <div className="actions"><label>Quantity<select disabled={!remaining} value={amount} onChange={e => selectQuantity(Number(e.target.value))}>
          {!remaining && <option value="0">0</option>}{Array.from({length: remaining}, (_,i) => <option key={i+1}>{i+1}</option>)}</select></label>
          <button className="button" disabled={!remaining} onClick={add}>{remaining ? 'Add to cart' : 'All available units in cart'}</button></div>
        <p role="status">{notice}</p>{cart[id] > 0 && <Link to="/cart">View shopping cart →</Link>}
      </div>
    </section>
  </>;
}
