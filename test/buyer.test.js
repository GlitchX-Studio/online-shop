import test from 'node:test';
import assert from 'node:assert/strict';
import { newDatabase, registerBuyer, signIn, issueMessage, consumeMessage, createOrder, payOrder, eligibleProducts } from '../src/buyer/model.js';

function fixture() {
  const db = newDatabase({'glitchx-headphones':1});
  const buyer = registerBuyer(db,'Test Buyer','buyer@example.test',{});
  buyer.cart = {'luma-desk-lamp':1};
  signIn(db,buyer);
  buyer.verified = true;
  buyer.addresses = [{id:'home',name:'Test Buyer',street:'Sample Street',city:'Lahore'}];
  return {db,buyer};
}
test('guest cart merges once and stays with its buyer', () => {
  const {db,buyer} = fixture();
  signIn(db,buyer);
  assert.deepEqual(db.guest,{});
  assert.deepEqual(buyer.cart,{'glitchx-headphones':1,'luma-desk-lamp':1});
  const other = registerBuyer(db,'Other','other@example.test',{});
  signIn(db,other);
  assert.deepEqual(other.cart,{});
  assert.deepEqual(other.orders,[]);
});
test('checkout snapshots two shops and retries the same unpaid order', () => {
  const {buyer} = fixture();
  const order = createOrder(buyer,'home');
  assert.equal(createOrder(buyer,'home').id,order.id);
  assert.equal(order.shipments.length,2);
  assert.equal(order.total,1864900);
  buyer.addresses[0].city='Karachi';
  assert.equal(order.address.city,'Lahore');
  payOrder(buyer,order.id,'Declined');
  assert.equal(order.payment,'Awaiting payment');
  assert.equal(payOrder(buyer,order.id,'Success'),true);
  assert.equal(payOrder(buyer,order.id,'Success'),false);
  assert.equal(order.attempts.length,2);
  assert.deepEqual(buyer.cart,{});
  assert.deepEqual(eligibleProducts(buyer),[]);
  order.shipments[0].status='Delivered';
  assert.equal(eligibleProducts(buyer).length,1);
});
test('changed carts and unverified buyers cannot complete checkout', () => {
  const {buyer} = fixture();
  buyer.verified=false;
  assert.throws(()=>createOrder(buyer,'home'));
  buyer.verified=true;
  const order=createOrder(buyer,'home');
  buyer.cart['luma-desk-lamp']=2;
  assert.throws(()=>payOrder(buyer,order.id,'Success'));
  payOrder(buyer,order.id,'Cancelled');
  assert.equal(buyer.cart['luma-desk-lamp'],2);
  assert.equal(payOrder(buyer,order.id,'Success'),false);
});
test('demo challenges expire, cap guesses and can be consumed only once', () => {
  const {db,buyer} = fixture();
  const old=issueMessage(db,buyer,'login');
  old.expires=0;
  assert.equal(consumeMessage(db,buyer,'login',old.code),false);
  const limited=issueMessage(db,buyer,'login');
  for(let i=0;i<5;i++) consumeMessage(db,buyer,'login','wrong');
  assert.equal(consumeMessage(db,buyer,'login',limited.code),false);
  const fresh=issueMessage(db,buyer,'login');
  assert.equal(consumeMessage(db,buyer,'login',fresh.code),true);
  assert.equal(consumeMessage(db,buyer,'login',fresh.code),false);
});

test('verification codes and links expire ten seconds after issue or resend', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 100000 });
  const { db, buyer } = fixture();
  const first = issueMessage(db, buyer, 'verify');
  t.mock.timers.tick(9999);
  assert.equal(consumeMessage(db, buyer, 'verify', first.code), true);
  for (const field of ['code', 'token']) {
    const fresh = issueMessage(db, buyer, 'verify');
    t.mock.timers.tick(10000);
    assert.equal(consumeMessage(db, buyer, 'verify', fresh[field]), false);
  }
  const login = issueMessage(db, buyer, 'login');
  assert.equal(login.expires - Date.now(), 600000);
});
