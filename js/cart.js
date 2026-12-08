// Pure cart logic. All money is in integer cents to avoid floating-point errors.
// No DOM access here, so everything can be unit-tested in Node.

export const DEFAULT_TAX_RATE = 0.085; // New Hampshire Meals & Rentals tax

/** Price of one unit of an item with the chosen options. */
export function unitPrice(item, selections = {}) {
  let price = item.price;
  for (const group of item.options || []) {
    const chosen = [].concat(selections[group.id] ?? []);
    for (const choiceId of chosen) {
      const choice = group.choices.find((c) => c.id === choiceId);
      if (choice) price += choice.price || 0;
    }
  }
  return price;
}

/** Checks that required single-choice groups are answered and limits are respected. */
export function validateSelections(item, selections = {}) {
  const errors = [];
  for (const group of item.options || []) {
    const chosen = [].concat(selections[group.id] ?? []);
    if (group.required && chosen.length === 0) errors.push(group.id);
    if (group.max && chosen.length > group.max) errors.push(group.id);
    for (const id of chosen) {
      if (!group.choices.some((c) => c.id === id)) errors.push(group.id);
    }
  }
  return errors;
}

/** Identical item + options + note share one line, so quantities merge. */
export function lineKey(itemId, selections = {}, note = '') {
  const sorted = Object.keys(selections)
    .sort()
    .map((k) => `${k}:${[].concat(selections[k]).sort().join(',')}`)
    .join('|');
  return `${itemId}#${sorted}#${note.trim()}`;
}

export function addLine(cart, { item, selections = {}, note = '', qty = 1 }) {
  const key = lineKey(item.id, selections, note);
  const existing = cart.find((l) => l.key === key);
  if (existing) {
    return cart.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
  }
  return [
    ...cart,
    { key, itemId: item.id, selections, note: note.trim(), qty, unitPrice: unitPrice(item, selections) },
  ];
}

export function setQty(cart, key, qty) {
  if (qty <= 0) return cart.filter((l) => l.key !== key);
  return cart.map((l) => (l.key === key ? { ...l, qty } : l));
}

export function totals(cart, taxRate = DEFAULT_TAX_RATE) {
  const subtotal = cart.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const tax = Math.round(subtotal * taxRate);
  return { subtotal, tax, total: subtotal + tax, count: cart.reduce((n, l) => n + l.qty, 0) };
}

/**
 * Re-checks the cart against the latest menu after a POS sync.
 * Sold-out or deleted items are removed; changed prices are updated.
 */
export function reconcile(cart, menuById) {
  const removed = [];
  const repriced = [];
  const next = [];
  for (const line of cart) {
    const item = menuById.get(line.itemId);
    if (!item || item.soldOut) {
      removed.push(line);
      continue;
    }
    const price = unitPrice(item, line.selections);
    if (price !== line.unitPrice) {
      repriced.push({ line, from: line.unitPrice, to: price });
      next.push({ ...line, unitPrice: price });
    } else {
      next.push(line);
    }
  }
  return { cart: next, removed, repriced };
}

export function formatMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  return `${sign}$${(Math.abs(cents) / 100).toFixed(2)}`;
}
