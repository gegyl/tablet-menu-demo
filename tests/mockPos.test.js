import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockPOS } from '../js/mockPos.js';
import { MENU } from '../js/data.js';

const fresh = () => new MockPOS(MENU, { latencyMs: 0 });
const line = (itemId, basePrice) => ({ itemId, qty: 1, selections: {}, basePrice });

test('changes since a version contain only newer edits', async () => {
  const pos = fresh();
  const { version } = await pos.getMenu();
  pos.setSoldOut('soda', true);
  pos.setPrice('milk-tea', 650);
  const { version: v2, changes } = await pos.getChangesSince(version);
  assert.equal(v2, version + 2);
  assert.deepEqual(changes.map((c) => [c.id, c.field, c.value]), [['soda', 'soldOut', true], ['milk-tea', 'price', 650]]);
  const none = await pos.getChangesSince(v2);
  assert.equal(none.changes.length, 0);
});

test('setting the same value twice does not bump the version', () => {
  const pos = fresh();
  pos.setSoldOut('soda', true);
  pos.setSoldOut('soda', true);
  assert.equal(pos.version, 2);
});

test('orders for sold-out items or stale prices are rejected', async () => {
  const pos = fresh();
  pos.setSoldOut('soda', true);
  pos.setPrice('milk-tea', 650);
  await assert.rejects(
    pos.submitOrder({ clientOrderId: 'a', lines: [line('soda', 295), line('milk-tea', 595)] }),
    (e) => e.code === 'REJECTED' && e.details.problems.length === 2,
  );
});

test('retrying the same order does not create a second ticket', async () => {
  const pos = fresh();
  const order = { clientOrderId: 'same-id', lines: [line('cucumber', 695)] };
  const first = await pos.submitOrder(order);
  const second = await pos.submitOrder(order);
  assert.equal(second.orderNumber, first.orderNumber);
  assert.equal(second.duplicate, true);
  assert.equal(pos.orders.length, 1);
});

test('offline POS fails with a network error', async () => {
  const pos = fresh();
  pos.offline = true;
  await assert.rejects(pos.getMenu(), (e) => e.code === 'NETWORK');
});
