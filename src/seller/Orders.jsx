import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice } from '../catalog';
import { useStore } from '../buyer/Store';
import { addressText, Field, Notice, orderLabel } from '../buyer/UI';
import { fulfil, sellerOrders } from './market';

export function SellerOrders() {
  const { db } = useStore();
  const [filter, setFilter] = useState('All');
  const orders = sellerOrders(db).filter((o) => filter === 'All' || o.shipment.status === filter);
  return (
    <>
      <h1>Shop orders</h1>
      <label className="seller-filter">
        Shipment status
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {['All', 'Processing', 'Shipped', 'Delivered'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <div className="panel-stack">
        {orders.map((order) => (
          <article className="panel" key={order.id}>
            <h3>
              <Link to={'/seller/orders/' + order.id}>{orderLabel(order)} →</Link>
            </h3>
            <p>
              {order.shipment.status} · {formatPrice(order.goods + order.shipment.shipping)} ·{' '}
              {new Date(order.created).toLocaleDateString()}
            </p>
          </article>
        ))}
        {!orders.length && <p>No shop orders match this status.</p>}
      </div>
    </>
  );
}
export function SellerOrderDetail() {
  const { db, update } = useStore();
  const { id } = useParams();
  const order = sellerOrders(db).find((o) => o.id === id);
  const [notice, setNotice] = useState('');
  if (!order)
    return (
      <>
        <h1>Order unavailable</h1>
        <Link to="/seller/orders">Shop orders</Link>
      </>
    );
  const { shipment } = order;
  function advance(event) {
    event.preventDefault();
    const tracking = String(new FormData(event.currentTarget).get('tracking') || '');
    try {
      update((d) => fulfil(d, id, shipment.status, tracking));
      setNotice('Shipment updated.');
    } catch (e) {
      setNotice(e.message);
    }
  }
  return (
    <>
      <Link to="/seller/orders">← Shop orders</Link>
      <h1>Order {orderLabel(order)}</h1>
      <div className="cart-layout">
        <section className="panel">
          <h2>Your shipment</h2>
          <p>
            {order.payment} · {shipment.status}
          </p>
          {shipment.lines.map(({ item, quantity }) => (
            <div className="order-line" key={item.id}>
              <span>
                {item.name} × {quantity}
              </span>
              <strong>{formatPrice(item.price * quantity)}</strong>
            </div>
          ))}
          <div className="order-line">
            <span>Delivery</span>
            <strong>{formatPrice(shipment.shipping)}</strong>
          </div>
          <div className="order-line total">
            <span>Shipment total</span>
            <strong>{formatPrice(order.goods + shipment.shipping)}</strong>
          </div>
          {shipment.tracking && <p>Tracking reference · {shipment.tracking}</p>}
          {order.payment === 'Paid' && ['Processing', 'Shipped'].includes(shipment.status) && (
            <form className="buyer-form" onSubmit={advance}>
              {shipment.status === 'Processing' && (
                <Field title="Tracking reference" name="tracking" maxLength={100} />
              )}
              <button className="button">
                {shipment.status === 'Processing' ? 'Mark as shipped' : 'Mark as delivered'}
              </button>
            </form>
          )}
          <Notice>{notice}</Notice>
        </section>
        <aside>
          <h2>Delivery address</h2>
          <strong>{order.address.name}</strong>
          <p>{addressText(order.address)}</p>
        </aside>
      </div>
    </>
  );
}
