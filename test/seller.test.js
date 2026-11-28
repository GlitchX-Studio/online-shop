import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newDatabase,
  registerBuyer,
  signIn,
  createOrder,
  payOrder,
  eligibleProducts,
} from '../src/buyer/model.js';
import {
  initializeMarket,
  applyForShop,
  updateStorefront,
  ownListings,
  publicInventory,
  saveListing,
  deleteDraft,
  sellerOrders,
  fulfil,
  deductStock,
} from '../src/seller/market.js';

function fixture() {
  const db = initializeMarket(newDatabase());
  const buyer = registerBuyer(db, 'Buyer', 'buyer@example.test', {});
  buyer.verified = true;
  buyer.addresses.push({ id: 'home', name: 'Demo Buyer', city: 'Lahore' });
  const vendors = ['peak-audio-pk', 'homecrafts'].map((slug) => {
    const user = registerBuyer(db, slug, slug + '@example.test', {});
    db.market.applications.push({ owner: user.id, slug, status: 'Approved' });
    return user;
  });
  signIn(db, buyer);
  return { db, buyer, vendors };
}
test('two sellers independently fulfil a buyer order', () => {
  const { db, buyer, vendors } = fixture();
  buyer.cart = { 'glitchx-headphones': 1, 'luma-desk-lamp': 1 };
  const order = createOrder(buyer, 'home', publicInventory(db));
  payOrder(buyer, order.id, 'Success', publicInventory(db));
  deductStock(db, order.cart);
  signIn(db, vendors[0]);
  assert.equal(sellerOrders(db)[0].goods, 1249900);
  assert.equal(sellerOrders(db)[0].shipment.lines.length, 1);
  assert.throws(() => fulfil(db, order.id, 'Processing', ''));
  fulfil(db, order.id, 'Processing', 'PK-123');
  assert.equal(order.shipments[1].status, 'Processing');
  assert.throws(() => fulfil(db, order.id, 'Processing', 'duplicate'));
  fulfil(db, order.id, 'Shipped', '');
  assert.equal(eligibleProducts(buyer).length, 1);
  signIn(db, vendors[1]);
  assert.equal(sellerOrders(db)[0].goods, 575000);
  assert.equal(sellerOrders(db)[0].shipment.tracking, '');
});
test('seller products are private until published and variants keep separate stock', () => {
  const { db, vendors } = fixture();
  signIn(db, vendors[0]);
  const fields = {
    name: 'Wireless test',
    category: 'Audio',
    description: 'Example',
    images: 'https://example.test/product.jpg',
    price: '100',
    stock: '3',
    state: 'Draft',
    variants: [{ label: 'Blue', price: '125', stock: '1' }],
  };
  const draft = saveListing(db, null, fields);
  assert.equal(
    publicInventory(db).some((p) => p.id === draft),
    false
  );
  deleteDraft(db, draft);
  const id = saveListing(db, null, { ...fields, state: 'Published' });
  const option = publicInventory(db).find((p) => p.parent === id);
  assert.equal(option.price, 12500);
  assert.equal(option.stock, 1);
  updateStorefront(db, { name: 'Peak Studio', city: 'Lahore', description: 'Test shop' });
  assert.equal(db.market.shops['peak-audio-pk'].name, 'Peak Studio');
  signIn(db, vendors[1]);
  assert.equal(
    ownListings(db).some((p) => p.id === id),
    false
  );
  assert.throws(() => saveListing(db, id, fields));
  signIn(db, vendors[0]);
  saveListing(db, id, { ...fields, state: 'Archived' });
  assert.equal(
    publicInventory(db).some((p) => p.id === id || p.parent === id),
    false
  );
  assert.throws(() => deleteDraft(db, id));
});
test('seller application masks the ID and permits resubmission only after rejection', () => {
  const { db } = fixture();
  const fields = {
    name: 'A',
    phone: '555',
    shopName: 'Pine Goods',
    slug: 'pine-goods',
    city: 'Lahore',
    dispatch: 'Demo street',
    description: 'Objects',
    category: 'Home',
    demoId: '12345-1234567-1',
  };
  assert.throws(() => applyForShop(db, { ...fields, demoId: '1234-51234567-1' }));
  applyForShop(db, fields);
  const app = db.market.applications.at(-1);
  assert.equal(app.lastFour, '5671');
  assert.equal(JSON.stringify(app).includes('12345-'), false);
  assert.throws(() => applyForShop(db, fields));
  assert.throws(() => ownListings(db));
  app.status = 'Rejected';
  applyForShop(db, fields);
  assert.equal(app.status, 'Pending');
});
