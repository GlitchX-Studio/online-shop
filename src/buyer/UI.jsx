import React from 'react';
import { Link, NavLink } from 'react-router-dom';

export function Field({title, ...props}) {
  return <label>{title}<input required {...props}/></label>;
}
export function Notice({children}) {
  return children ? <p className="notice" role="status">{children}</p> : null;
}
export function AccountFrame({title, children}) {
  return <><p className="crumb"><Link to="/">Marketplace</Link> / Buyer account</p><h1>{title}</h1>
    <nav className="account-tabs" aria-label="Buyer account">
      <NavLink end to="/account">Settings</NavLink><NavLink to="/account/addresses">Addresses</NavLink>
      <NavLink end to="/account/orders">Orders</NavLink><NavLink to="/account/reviews">Reviews</NavLink>
    </nav>{children}</>;
}
export function DemoMessage({message, href}) {
  return message && <details className="demo-message"><summary>Open demo inbox</summary>
    {href && <p><Link to={href}>{message.purpose === 'verify' ? 'Open verification link' : 'Open password reset link'}</Link></p>}
    <p>Demo code <strong>{message.code}</strong></p><small>Expires after {message.lifetimeSeconds === 10 ? '10 seconds' : '10 minutes'}. This preview stores messages in this browser.</small></details>;
}
export function orderLabel(order) { return order.id.slice(0,11).toUpperCase(); }
export function addressText(address) { return [address.street,address.city,address.postal].filter(Boolean).join(', '); }
