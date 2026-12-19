# Gym Subscriptions

Gym or training-center subscriptions: plans, renewals, payments, QR check-in and expiry alerts.

**Suggested price:** $39 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Subscriptions and check-in |

## Features
- Subscription plans (monthly/quarterly/yearly) with editable prices
- Members with QR cards and automatic status
- One-tap renewal that starts after the current period
- Payment records with method and history
- Daily check-in by search or QR scan with duplicate protection
- Expiring-soon list with WhatsApp renewal message
- Six-month revenue report and attendance trends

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
