import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanCart, summarizeCart } from '../src/catalog.js';

test('two shops contribute one delivery fee each', () => {
  const order = summarizeCart({ 'glitchx-headphones': 1, 'luma-desk-lamp': 1 });
  assert.deepEqual(Object.keys(order.groups), ['peak-audio-pk', 'homecrafts']);
  assert.equal(order.subtotal, 1824900);
  assert.equal(order.shipping, 40000);
  assert.equal(order.total, 1864900);
});

test('saved guest quantities respect available stock', () => {
  assert.deepEqual(cleanCart({ 'glitchx-headphones': 500, 'luma-desk-lamp': -1, missing: 2 }), { 'glitchx-headphones': 12 });
  assert.deepEqual(cleanCart(null), {});
  assert.equal(summarizeCart({}).shipping, 0);
});
