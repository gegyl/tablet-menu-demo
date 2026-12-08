# Tablet Ordering Menu Demo

A bilingual (English / 简体中文) self-ordering menu for restaurant tablets, with a simulated POS integration.
Guests browse dishes, pick options, and send orders to the kitchen; the menu stays in sync with the POS when items sell out or prices change.

**Live demo:** https://gegyl.github.io/tablet-menu-demo/

![Menu in English](docs/menu-en.webp)

## Why I built this

I maintained a tablet ordering menu for a real Chinese restaurant in New Hampshire. The hard parts weren't the screens. They were keeping the tablet in step with the POS, handling a dish that sells out while a guest is still ordering, and serving staff and guests who read Chinese and English.
That code is private, so this repository rebuilds the core ideas from scratch with a fictional restaurant ("Bamboo Bowl") and made-up data.

## Features

- **Bilingual UI**: one tap switches every label, dish name and option between English and Simplified Chinese.
- **Dish options**: required choices (noodle type, spice level), add-ons with prices and a limit, special requests, quantity.
- **Cart with tax**: merges identical lines and calculates New Hampshire's 8.5% meals tax.
- **POS sync**: the tablet polls the POS for changes since its last menu version and gets only what changed.
- **Live reconciliation**: when a dish sells out or a price changes, the open cart is fixed right away and the guest is told what changed.
- **Server-side validation**: the POS rejects orders with sold-out items or stale prices, so the tablet can never charge an outdated price.
- **Offline-safe ordering**: if the POS is unreachable, the order is saved and retried automatically. Each order carries a client ID, so a retry never creates a duplicate kitchen ticket.
- **Staff panel**: mark dishes sold out, change prices and simulate a POS outage to see all of the above happen.

![Menu in Chinese](docs/menu-zh.webp)

## Try it

1. Add a few dishes to the order.
2. Open **Staff**, untick **Available** on a dish in the cart, or change its price, then tap **Sync now**.
3. Tick **Simulate POS offline** and send the order. Untick it, and the saved order goes through with an order number.

## How it works

```
Tablet (browser)                         Mock POS (js/mockPos.js)
───────────────                          ────────────────────────
initial load ── getMenu() ─────────────▶ full menu + version
every 8 s    ── getChangesSince(v) ────▶ only newer changes
                 reconcile cart ◀────────
send order   ── submitOrder(order) ────▶ validates items and prices
                 NETWORK error → keep in outbox, retry next sync
                 REJECTED     → re-sync, show what changed
```

| File | What it does |
| --- | --- |
| `js/cart.js` | Pure cart logic: option pricing, validation, line merging, tax, reconciliation. Money is stored in integer cents. |
| `js/mockPos.js` | In-browser stand-in for a POS API: versioned change log, order validation, idempotent order IDs, simulated latency and outages. |
| `js/app.js` | UI rendering, events, sync loop and the offline order queue. |
| `js/data.js` | Demo menu and all UI text in both languages. |
| `tests/` | Unit tests for the cart and the POS mock. |

No framework, no build step and no dependencies. It runs from any static host.

## Run locally

```bash
git clone https://github.com/gegyl/tablet-menu-demo.git
cd tablet-menu-demo
npm start          # serves on http://localhost:8080 (needs Python 3)
npm test           # 14 tests, Node 20+
```

The table number comes from the URL, e.g. `?table=7`.

## What a production version would add

- Replace the mock with a real POS API (for example Toast) behind a small server that holds the API keys.
- Push updates over webhooks or WebSockets instead of polling.
- Kiosk mode on Android tablets, plus a staff PIN.
- Menu photos and item management in an admin page.

## License

MIT. All restaurant names, dishes and prices in this demo are fictional.
