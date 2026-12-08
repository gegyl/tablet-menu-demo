import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  unitPrice, validateSelections, lineKey, addLine, setQty, totals, reconcile, formatMoney,
} from '../js/cart.js';
import { MENU } from '../js/data.js';

const beef = MENU.find((i) => i.id === 'beef-soup'); // $14.95, add-ons
const dumplings = MENU.find((i) => i.id === 'pork-dumplings'); // $9.95, pan-fried +$1.00

test('unit price adds option prices', () => {
  assert.equal(unitPrice(beef, { noodle: 'hand', spice: 'mild' }), 1495);
  assert.equal(unitPrice(beef, { noodle: 'hand', spice: 'mild', addons: ['egg', 'beef'] }), 1495 + 150 + 400);
  assert.equal(unitPrice(dumplings, { style: 'fried' }), 1095);
});

test('required options must be chosen', () => {
  assert.deepEqual(validateSelections(beef, { addons: ['egg'] }), ['noodle', 'spice']);
  assert.deepEqual(validateSelections(beef, { noodle: 'wide', spice: 'hot' }), []);
});

test('option limits and unknown choices are rejected', () => {
  const tooMany = { noodle: 'wide', spice: 'hot', addons: ['egg', 'beef', 'greens', 'noodles'] };
  assert.deepEqual(validateSelections(beef, tooMany), ['addons']);
  assert.deepEqual(validateSelections(beef, { noodle: 'spaghetti', spice: 'hot' }), ['noodle']);
});

test('line key ignores the order options were tapped in', () => {
  assert.equal(
    lineKey('beef-soup', { addons: ['egg', 'beef'], spice: 'hot' }),
    lineKey('beef-soup', { spice: 'hot', addons: ['beef', 'egg'] }),
  );
});

test('same item and options merge; different note makes a new line', () => {
  let cart = [];
  cart = addLine(cart, { item: beef, selections: { noodle: 'hand', spice: 'mild' } });
  cart = addLine(cart, { item: beef, selections: { spice: 'mild', noodle: 'hand' }, qty: 2 });
  assert.equal(cart.length, 1);
  assert.equal(cart[0].qty, 3);
  cart = addLine(cart, { item: beef, selections: { noodle: 'hand', spice: 'mild' }, note: 'no cilantro' });
  assert.equal(cart.length, 2);
});

test('setting quantity to zero removes the line', () => {
  let cart = addLine([], { item: dumplings, selections: { style: 'boiled' } });
  cart = setQty(cart, cart[0].key, 0);
  assert.deepEqual(cart, []);
});

test('totals use cents and round tax to the nearest cent', () => {
  let cart = addLine([], { item: beef, selections: { noodle: 'hand', spice: 'mild' }, qty: 2 }); // 29.90
  cart = addLine(cart, { item: dumplings, selections: { style: 'fried' } }); // 10.95
  const t = totals(cart, 0.085);
  assert.equal(t.subtotal, 4085);
  assert.equal(t.tax, 347); // 4085 * 0.085 = 347.225
  assert.equal(t.total, 4432);
  assert.equal(t.count, 3);
});

test('reconcile removes sold-out items and updates changed prices', () => {
  let cart = addLine([], { item: beef, selections: { noodle: 'hand', spice: 'mild' } });
  cart = addLine(cart, { item: dumplings, selections: { style: 'boiled' } });
  const menu = new Map(MENU.map((i) => [i.id, { ...i }]));
  menu.get('beef-soup').price = 1595;
  menu.get('pork-dumplings').soldOut = true;
  const result = reconcile(cart, menu);
  assert.equal(result.cart.length, 1);
  assert.equal(result.cart[0].unitPrice, 1595);
  assert.equal(result.removed[0].itemId, 'pork-dumplings');
  assert.deepEqual([result.repriced[0].from, result.repriced[0].to], [1495, 1595]);
});

test('money formatting', () => {
  assert.equal(formatMoney(4432), '$44.32');
  assert.equal(formatMoney(5), '$0.05');
});
