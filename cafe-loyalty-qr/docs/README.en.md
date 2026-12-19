# Cafe Loyalty QR

Loyalty points for cafés and restaurants with a customer QR card and reward redemption — fully offline.

**Suggested price:** $19 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Loyalty admin and cashier |

## Features
- Printed customer card with a unique QR code
- Cashier search by phone, code or camera QR scan
- Automatic points from the bill amount or manual entry
- Custom rewards with balance checks
- Balance, total earned and redeemed per customer
- Ready WhatsApp message with the customer balance
- CSV export and top-customer report

## Run it
1. Unzip onto any static host (or just open `index.html`).
2. No database, no server, no API keys.
3. All data is stored in the browser (localStorage). Start from the Settings screen to add your own data.
4. The Install button turns it into a home-screen app (PWA) that works offline.

## Notes for the buyer
- Data lives in the browser: take a backup from Settings regularly and use it to move to another device.
- To change the app name, currency or colours edit `config.js` and `app.css` (theme variables at the top of `assets/base.css`).
- Public pages (booking / invitation / verification) run on the same device. Upload the folder to a host and share the link to publish them.

## Support
See `docs/INSTALL.md` for hosting steps and `docs/PI.md` for the Pi build.
