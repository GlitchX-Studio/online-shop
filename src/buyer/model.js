import { publicInventory } from '../seller/market.js';
import { cleanCart, summarizeCart, shippingPerShop } from '../catalog.js';

export const databaseKey = 'glitchx.buyer-demo.v1';
export const normalizeEmail = value => value.trim().toLowerCase();
export const uid = () => crypto.randomUUID();

export function newDatabase(guest = {}) {
  return { users: [], current: null, guest: cleanCart(guest), messages: [] };
}
export function activeBuyer(db) {
  return db.users.find(user => user.id === db.current) || null;
}
export function requireBuyer(db) {
  const buyer = activeBuyer(db);
  if (!buyer) throw Error('Please sign in to continue.');
  return buyer;
}
export function registerBuyer(db, name, email, credential) {
  if (db.users.some(user => user.email === email)) throw Error('That email already has a demo account.');
  const buyer = { id: uid(), name, email, credential, verified: false, addresses: [], orders: [], reviews: [], cart: {}, remembered: false };
  db.users.push(buyer);
  return buyer;
}
export function signIn(db, buyer) {
  const merged = { ...buyer.cart };
  for (const [id, quantity] of Object.entries(db.guest)) merged[id] = (merged[id] || 0) + quantity;
  buyer.cart = cleanCart(merged, publicInventory(db));
  db.guest = {};
  db.current = buyer.id;
}
export function issueMessage(db, buyer, purpose) {
  db.messages = db.messages.filter(msg => msg.expires > Date.now() && !(msg.user === buyer.id && msg.purpose === purpose));
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  const lifetimeSeconds = purpose === 'verify' ? 10 : 600;
  const message = { lifetimeSeconds, user: buyer.id, purpose, code, token:uid(), expires: Date.now() + lifetimeSeconds * 1000, attempts: 0 };
  db.messages.push(message);
  return message;
}
export function consumeMessage(db, buyer, purpose, code) {
  const msg = db.messages.find(m => m.user === buyer.id && m.purpose === purpose);
  if (!msg || msg.expires <= Date.now() || msg.attempts >= 5) return false;
  msg.attempts++;
  if (msg.code !== code && !(purpose !== 'login' && msg.token === code)) return false;
  db.messages = db.messages.filter(m => m !== msg);
  return true;
}

export async function passwordRecord(password, salt = uid()) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', iterations:210000, salt:encoder.encode(salt)}, key, 256);
  return { salt, digest: Array.from(new Uint8Array(bits), n => n.toString(16).padStart(2,'0')).join('') };
}

export function createOrder(buyer, addressId, inventory) {
  if (!buyer.verified) throw Error('Verify your email to continue.');
  const address = buyer.addresses.find(row => row.id === addressId);
  if (!address) throw Error('Choose a saved delivery address.');
  const cart = cleanCart(buyer.cart, inventory);
  const { groups, subtotal, shipping, total } = summarizeCart(cart, inventory);
  if (!total) throw Error('Your cart is empty.');
  const pending = buyer.orders.find(order => order.payment === 'Awaiting payment' && order.address.id === addressId && order.subtotal === subtotal && order.shipments.every(s=>s.lines.every(line=>groups[s.shop]?.find(l=>l.item.id===line.item.id)?.item.price===line.item.price))
    && JSON.stringify(order.cart) === JSON.stringify(cart) && JSON.stringify(order.address) === JSON.stringify(address));
  if (pending) return pending;
  // Supersede older drafts so a stale payment tab cannot charge a different basket.
  for (const order of buyer.orders) if (order.payment === 'Awaiting payment') order.payment = 'Cancelled';
  const order = { id: 'GX-' + uid(), created: Date.now(), address: {...address}, cart, subtotal, shipping, total,
    payment: 'Awaiting payment', attempts: [], shipments: Object.entries(groups).map(([shop, lines]) => ({
      shop, lines:structuredClone(lines), shipping: shippingPerShop, status:'Awaiting payment', tracking:''
    })) };
  buyer.orders.unshift(order);
  return order;
}
export function payOrder(buyer, id, outcome, inventory) {
  const order = buyer.orders.find(row => row.id === id);
  if (!order || order.payment !== 'Awaiting payment') return false;
  if (!['Success','Declined','Cancelled'].includes(outcome)) throw Error('Unknown payment outcome.');
  if (outcome === 'Success' && (JSON.stringify(cleanCart(buyer.cart, inventory)) !== JSON.stringify(order.cart) || (inventory && order.shipments.some(s=>s.lines.some(line=>inventory.find(item=>item.id===line.item.id)?.price!==line.item.price)))))
    throw Error('Your cart changed. Return to checkout to review it.');
  order.attempts.push({ outcome, time:Date.now() });
  if (outcome === 'Success') {
    order.payment = 'Paid';
    buyer.cart = {};
    order.shipments.forEach(shipment => { shipment.status = 'Processing'; });
  }
  if (outcome === 'Cancelled') order.payment = 'Cancelled';
  return true;
}
export function eligibleProducts(buyer) {
  const items = new Map();
  for (const order of buyer.orders) for (const shipment of order.shipments) {
    if (order.payment === 'Paid' && shipment.status === 'Delivered')
      for (const {item} of shipment.lines) items.set(item.id,item);
  }
  return [...items.values()];
}
