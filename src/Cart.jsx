import { useStore } from './buyer/Store';
import React from 'react';
import { Link } from 'react-router-dom';
import { formatPrice, shippingPerShop, summarizeCart } from './catalog';

export default function Cart({ cart, setQuantity }) {
  const { products, shops } = useStore();
  const { groups, subtotal, shipping, total } = summarizeCart(cart, products);
  return <><h1>Shopping cart</h1>{!Object.keys(groups).length
    ? <section className="empty"><h2>Your cart is empty</h2><Link className="button" to="/catalog">Explore the catalog</Link></section>
    : <div className="cart-layout"><div>{Object.entries(groups).map(([slug, lines]) =>
      <section className="cart-group" key={slug}><h2><Link to={'/shops/' + slug}>{shops[slug].name}</Link></h2>
        {lines.map(({item, quantity}) => <article className="cart-row" key={item.id}>
          <img src={item.photo} alt={item.name} /><div><h3><Link to={'/products/' + item.id}>{item.name}</Link></h3><p>{formatPrice(item.price)} each</p>
            <div className="quantity"><button aria-label={'Decrease ' + item.name} disabled={quantity <= 1} onClick={() => setQuantity(item.id,quantity-1)}>−</button>
              <span>{quantity}</span><button aria-label={'Increase ' + item.name} disabled={quantity >= item.stock} onClick={() => setQuantity(item.id,quantity+1)}>+</button>
              <button className="remove" onClick={() => setQuantity(item.id,0)}>Remove</button></div></div><strong>{formatPrice(item.price * quantity)}</strong>
        </article>)}<p>Shop delivery · {formatPrice(shippingPerShop)}</p>
      </section>)}</div><aside><h2>Order summary</h2><dl>
        <div><dt>Items subtotal</dt><dd>{formatPrice(subtotal)}</dd></div><div><dt>Shipping</dt><dd>{formatPrice(shipping)}</dd></div>
        <div className="total"><dt>Total</dt><dd>{formatPrice(total)}</dd></div></dl>
        <div className="buyer-form"><Link className="button" to="/checkout">Continue to checkout</Link><Link to="/catalog">Continue shopping →</Link></div>
      </aside></div>}</>;
}
