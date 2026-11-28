import { products, shops } from '../catalog.js';

export function initializeMarket(db) {
  if (!db.market)
    db.market = {
      shops: structuredClone(shops),
      listings: products.map((item) => ({
        ...item,
        state: 'Published',
        everPublished: true,
        images: [item.photo],
        variants: [],
      })),
      applications: [],
    };
  return db;
}
export function publicInventory(db) {
  if (!db?.market) return products;
  return db.market.listings
    .filter(
      (item) =>
        item.state === 'Published' &&
        db.market.shops[item.shop] &&
        !db.market.applications.some((app) => app.slug === item.shop && app.status === 'Suspended')
    )
    .flatMap((item) => [
      item,
      ...item.variants.map((v) => ({
        ...item,
        id: v.id,
        parent: item.id,
        name: item.name + ' · ' + v.label,
        price: v.price,
        stock: v.stock,
      })),
    ]);
}
export function applicant(db) {
  return db.market.applications.find((row) => row.owner === db.current);
}
export function seller(db) {
  const row = applicant(db);
  if (!row || row.status !== 'Approved') throw Error('An approved shop is required.');
  return row;
}
export function imageUrl(value) {
  if (!value) return '';
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw Error('Enter a complete HTTPS image URL.');
  }
  if (parsed.protocol !== 'https:') throw Error('Use HTTPS for image URLs.');
  return parsed.href;
}
export function applyForShop(db, fields) {
  const user = db.users.find((row) => row.id === db.current);
  if (!user?.verified) throw Error('Verify your buyer email first.');
  const previous = applicant(db);
  if (previous && previous.status !== 'Rejected') throw Error('You already have an application.');
  const slug = fields.slug.trim().toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || Object.hasOwn(Object.prototype, slug))
    throw Error('Choose a shop URL using letters, numbers and hyphens.');
  if (
    Object.hasOwn(db.market.shops, slug) ||
    db.market.applications.some((a) => a.owner !== user.id && a.slug === slug)
  )
    throw Error('This shop URL is taken.');
  const id = fields.demoId.trim();
  if (!/^(?:\d{13}|\d{5}-\d{7}-\d)$/.test(id))
    throw Error('Enter 13 fictional digits, plain or in 12345-1234567-1 format.');
  const application = {
    owner: user.id,
    slug,
    email: user.email,
    lastFour: id.replaceAll('-', '').slice(-4),
    status: 'Pending',
    reason: '',
    submitted: Date.now(),
  };
  for (const key of ['name', 'phone', 'shopName', 'category', 'description', 'city', 'dispatch']) {
    application[key] = fields[key].trim();
    if (!application[key]) throw Error('Complete all required fields.');
  }
  application.logo = imageUrl(fields.logo);
  application.banner = imageUrl(fields.banner);
  if (previous) Object.assign(previous, application);
  else db.market.applications.push(application);
}
export function updateStorefront(db, fields) {
  const { slug } = seller(db);
  const shop = db.market.shops[slug];
  for (const key of ['name', 'city', 'description']) {
    if (!fields[key]?.trim()) throw Error('Complete the shop name, city and description.');
  }
  Object.assign(shop, {
    name: fields.name.trim(),
    city: fields.city.trim(),
    description: fields.description.trim(),
    logo: imageUrl(fields.logo),
    banner: imageUrl(fields.banner),
    initials: fields.name.trim().slice(0, 2).toUpperCase(),
  });
}
export function ownListings(db) {
  const { slug } = seller(db);
  return db.market.listings.filter((item) => item.shop === slug);
}
function amount(value) {
  const n = Number(value);
  if (
    String(value).trim() === '' ||
    !Number.isFinite(n) ||
    n <= 0 ||
    !Number.isSafeInteger(Math.round(n * 100))
  )
    throw Error('Enter a positive price in PKR.');
  return Math.round(n * 100);
}
function quantity(value) {
  const n = Number(value);
  if (String(value).trim() === '' || !Number.isSafeInteger(n) || n < 0 || n > 1000000)
    throw Error('Enter a whole stock quantity from 0 to 1,000,000.');
  return n;
}
export function saveListing(db, id, fields) {
  const { slug } = seller(db);
  const old = id && ownListings(db).find((item) => item.id === id);
  if (id && !old) throw Error('Listing unavailable.');
  const images = fields.images
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map(imageUrl);
  if (
    !fields.name.trim() ||
    !fields.category.trim() ||
    !fields.description.trim() ||
    !images.length
  )
    throw Error('Complete the listing and add a product photo.');
  if (!['Draft', 'Published', 'Archived'].includes(fields.state))
    throw Error('Invalid listing status.');
  const variants = fields.variants.map((v) => {
    if (!v.label.trim()) throw Error('Give each variant a name.');
    const existing = old?.variants.find((row) => row.id === v.id);
    return {
      id: existing?.id || crypto.randomUUID(),
      label: v.label.trim(),
      price: amount(v.price),
      stock: quantity(v.stock),
    };
  });
  if (new Set(variants.map((v) => v.label.toLowerCase())).size !== variants.length)
    throw Error('Each variant needs a unique name.');
  const item = {
    id: old?.id || crypto.randomUUID(),
    shop: slug,
    name: fields.name.trim(),
    category: fields.category.trim(),
    description: fields.description.trim(),
    price: amount(fields.price),
    stock: quantity(fields.stock),
    images,
    photo: images[0],
    variants,
    state: fields.state,
    everPublished: !!old?.everPublished || fields.state === 'Published',
  };
  if (old) Object.assign(old, item);
  else db.market.listings.push(item);
  return item.id;
}
export function deleteDraft(db, id) {
  const item = ownListings(db).find((row) => row.id === id);
  if (!item || item.state !== 'Draft' || item.everPublished)
    throw Error('Only unused drafts can be deleted.');
  db.market.listings = db.market.listings.filter((row) => row.id !== id);
}
export function sellerOrders(db) {
  const { slug } = seller(db);
  const result = [];
  for (const user of db.users)
    for (const order of user.orders) {
      if (order.id === 'GX-DEMO-DELIVERED' || !['Paid', 'Refunded'].includes(order.payment))
        continue;
      const shipment = order.shipments.find((s) => s.shop === slug);
      if (shipment)
        result.push({
          id: order.id,
          created: order.created,
          address: order.address,
          payment: order.payment,
          shipment,
          goods: shipment.lines.reduce((sum, line) => sum + line.quantity * line.item.price, 0),
        });
    }
  return result.sort((a, b) => b.created - a.created);
}
export function fulfil(db, id, expected, tracking) {
  const order = sellerOrders(db).find((o) => o.id === id);
  if (!order || order.payment !== 'Paid' || order.shipment.status !== expected)
    throw Error('Refresh the shipment and check its current status.');
  if (expected === 'Processing') {
    if (!tracking.trim()) throw Error('Enter a tracking reference before shipping.');
    order.shipment.tracking = tracking.trim();
    order.shipment.status = 'Shipped';
  } else if (expected === 'Shipped') order.shipment.status = 'Delivered';
  else throw Error('This shipment is already complete.');
}
export function deductStock(db, cart) {
  for (const item of db.market.listings)
    for (const sku of [item, ...item.variants]) {
      if (cart[sku.id]) sku.stock -= cart[sku.id];
    }
}
