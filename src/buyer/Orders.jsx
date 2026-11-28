import { publicInventory, deductStock } from '../seller/market';
import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { formatPrice, shippingPerShop, summarizeCart } from '../catalog';
import { createOrder, issueMessage, payOrder, requireBuyer } from './model';
import { useStore } from './Store';
import { AccountFrame, addressText, Notice, orderLabel } from './UI';

function Totals({order}) {
  return <dl><div><dt>Items subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
    <div><dt>Delivery</dt><dd>{formatPrice(order.shipping)}</dd></div>
    <div className="total"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div></dl>;
}
function Shipment({shipment}) {
  const {shops} = useStore();
  return <article className="panel"><div className="section-heading"><h3>{shops[shipment.shop].name}</h3><small>{shipment.status}</small></div>
    {shipment.lines.map(({item,quantity}) => <div className="order-line" key={item.id}><span>{item.name} × {quantity}</span><strong>{formatPrice(item.price * quantity)}</strong></div>)}
    <div className="order-line"><span>Shop delivery</span><span>{formatPrice(shipment.shipping)}</span></div>
    {shipment.tracking && <p>Tracking reference · {shipment.tracking}</p>}</article>;
}

export function Checkout() {
  const { buyer, update } = useStore();
  const [selected,select] = useState('');
  const [error,setError] = useState('');
  const navigate = useNavigate();
  const {products} = useStore();
  const summary = summarizeCart(buyer.cart,products);
  const address = buyer.addresses.find(row => row.id === selected) || buyer.addresses.find(row => row.primary) || buyer.addresses[0];
  if (!summary.total) return <><h1>Checkout</h1><p>Your cart is empty.</p><Link to="/catalog">Browse the catalog →</Link></>;
  function next() {
    if (!buyer.verified) {
      update(draft => issueMessage(draft,requireBuyer(draft),'verify'));
      navigate('/verify-email?next=checkout&email='+encodeURIComponent(buyer.email)); return;
    }
    try {
      const id = update(draft => createOrder(requireBuyer(draft),address?.id,publicInventory(draft)).id);
      navigate('/payment/'+id);
    } catch(e) {setError(e.message);}
  }
  return <><Link className="crumb" to="/cart">← Shopping cart</Link><h1>Checkout</h1><div className="cart-layout">
    <div className="panel-stack"><section className="panel"><h2>Delivery address</h2>
      {address && <label>Deliver to<select value={address.id} onChange={e => select(e.target.value)}>{buyer.addresses.map(row =>
        <option key={row.id} value={row.id}>{row.name} · {addressText(row)}</option>)}</select></label>}
      <Link to="/account/addresses?next=checkout">{address ? 'Manage addresses' : 'Add a delivery address'} →</Link></section>
      {Object.entries(summary.groups).map(([shop,lines]) => <Shipment key={shop} shipment={{shop,lines,shipping:shippingPerShop}}/>)}</div>
    <aside><h2>Order summary</h2><Totals order={summary}/><Notice>{error}</Notice>
      <button className="button" disabled={!address} onClick={next}>{buyer.verified ? 'Continue to demo payment' : 'Verify email to continue'}</button></aside></div></>;
}
export function Payment() {
  const {id} = useParams();
  const {buyer,update} = useStore();
  const navigate = useNavigate();
  const [notice,setNotice] = useState('');
  const order = buyer.orders.find(row=>row.id===id);
  if (!order) return <OrderMissing/>;
  if (order.payment === 'Paid') return <Navigate replace to={'/orders/'+id+'/confirmation'}/>;
  if (order.payment === 'Cancelled') return <Navigate replace to={'/account/orders/'+id}/>;
  function attempt(outcome) {
    try {
      update(d => {
        const buyer = requireBuyer(d);
        const cart = buyer.orders.find(row=>row.id===id)?.cart;
        if (payOrder(buyer,id,outcome,publicInventory(d)) && outcome==='Success') deductStock(d,cart);
      });
      if (outcome === 'Success') navigate('/orders/'+id+'/confirmation',{replace:true});
      if (outcome === 'Cancelled') navigate('/cart',{replace:true});
      if (outcome === 'Declined') setNotice('Payment declined. Your cart is saved. You can retry or cancel.');
    } catch(e) { setNotice(e.message); }
  }
  return <section className="auth-panel"><p className="crumb">Order {orderLabel(order)}</p><h1>Demo payment</h1>
    <p>Demo payment — no money will be charged.</p><Totals order={order}/><Notice>{notice}</Notice>
    <div className="buyer-form"><button className="button" onClick={()=>attempt('Success')}>Simulate success</button>
      <button onClick={()=>attempt('Declined')}>Simulate decline</button><button onClick={()=>attempt('Cancelled')}>Cancel payment</button>
      <Link to="/checkout">Return to checkout</Link></div></section>;
}
function OrderMissing() {
  return <><h1>Order unavailable</h1><Link to="/account/orders">Your orders →</Link></>;
}
export function Confirmation() {
  const {id} = useParams();
  const {buyer} = useStore();
  const order = buyer.orders.find(row=>row.id===id);
  if (!order) return <OrderMissing/>;
  if (order.payment !== 'Paid') return <Navigate replace to={'/account/orders/'+id}/>;
  return <section className="auth-panel"><p className="eyebrow">Payment successful</p><h1>Order confirmed</h1>
    <p>Order {orderLabel(order)} · {formatPrice(order.total)}</p><p>{order.shipments.length} shop shipment(s) for {order.address.name}.</p>
    <Link className="button" to={'/account/orders/'+id}>View order and tracking</Link></section>;
}
export function Orders() {
  const {buyer,shops} = useStore();
  return <AccountFrame title="Your orders">{buyer.orders.length === 0 && <div className="panel"><p>You haven’t placed an order yet.</p><Link to="/catalog">Start shopping →</Link></div>}
    <div className="panel-stack">{buyer.orders.map(order => <article key={order.id} className="panel"><h3><Link to={'/account/orders/'+order.id}>{orderLabel(order)} →</Link></h3>
      <p>{new Date(order.created).toLocaleDateString()} · {order.payment} · {formatPrice(order.total)}</p>
      <small>{order.shipments.map(s => shops[s.shop].name + ' · ' + s.status).join(' / ')}</small></article>)}</div></AccountFrame>;
}
export function OrderDetails() {
  const {buyer} = useStore();
  const {id} = useParams();
  const order = buyer.orders.find(row=>row.id===id);
  if (!order) return <OrderMissing/>;
  return <AccountFrame title={'Order '+orderLabel(order)}><div className="cart-layout"><div className="panel-stack">
    {order.shipments.map(s => <Shipment key={s.shop} shipment={s}/>)}
    {order.shipments.some(s=>s.status==='Delivered') && <Link to="/account/reviews">Review delivered products →</Link>}</div>
    <aside><h2>{order.payment}</h2><Totals order={order}/><h3>Deliver to {order.address.name}</h3><p>{addressText(order.address)}</p>
      {order.payment==='Awaiting payment' && <Link to={'/payment/'+order.id}>Resume payment →</Link>}
      {order.attempts.length>0 && <details><summary>Payment history</summary>{order.attempts.map((a,i)=><p key={i}>{a.outcome} · {new Date(a.time).toLocaleString()}</p>)}</details>}</aside></div></AccountFrame>;
}
