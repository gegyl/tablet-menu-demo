// A fake POS backend that runs in the browser.
// It behaves like a real POS API: it owns the "true" menu, keeps a version
// number, returns only what changed since a given version, and validates
// orders before accepting them. Network latency and outages are simulated.

const clone = (x) => JSON.parse(JSON.stringify(x));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class PosError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.code = code;
    this.details = details;
  }
}

export class MockPOS {
  constructor(menu, { latencyMs = 300 } = {}) {
    this.items = new Map(clone(menu).map((i) => [i.id, i]));
    this.version = 1;
    this.changelog = []; // { version, id, field, value }
    this.latencyMs = latencyMs;
    this.offline = false;
    this.nextOrder = 101;
    this.orders = [];
  }

  async #call(fn) {
    await wait(this.latencyMs);
    if (this.offline) throw new PosError('NETWORK');
    return fn();
  }

  /** Full menu snapshot, used on first load. */
  getMenu() {
    return this.#call(() => ({ version: this.version, items: clone([...this.items.values()]) }));
  }

  /** Only the changes after `since`. Cheap to poll. */
  getChangesSince(since) {
    return this.#call(() => ({
      version: this.version,
      changes: clone(this.changelog.filter((c) => c.version > since)),
    }));
  }

  /** Accepts an order only if every item is available at the price the tablet showed. */
  submitOrder(order) {
    return this.#call(() => {
      const problems = [];
      for (const line of order.lines) {
        const item = this.items.get(line.itemId);
        if (!item || item.soldOut) problems.push({ itemId: line.itemId, reason: 'SOLD_OUT' });
        else if (line.basePrice !== item.price) problems.push({ itemId: line.itemId, reason: 'PRICE_CHANGED' });
      }
      if (problems.length) throw new PosError('REJECTED', { problems });
      // Idempotency: the same clientOrderId never creates two kitchen tickets.
      const dup = this.orders.find((o) => o.clientOrderId === order.clientOrderId);
      if (dup) return { orderNumber: dup.orderNumber, duplicate: true };
      const saved = { ...clone(order), orderNumber: this.nextOrder++, receivedAt: Date.now() };
      this.orders.push(saved);
      return { orderNumber: saved.orderNumber };
    });
  }

  // ---- "Back office" actions: a manager changing things in the POS ----
  #change(id, field, value) {
    const item = this.items.get(id);
    if (!item || item[field] === value) return;
    item[field] = value;
    this.version += 1;
    this.changelog.push({ version: this.version, id, field, value });
  }

  setSoldOut(id, soldOut) {
    this.#change(id, 'soldOut', soldOut);
  }

  setPrice(id, cents) {
    if (Number.isInteger(cents) && cents > 0) this.#change(id, 'price', cents);
  }
}
