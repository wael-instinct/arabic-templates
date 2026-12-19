# Arabic Invoice & Quote

Arabic RTL invoices and quotations with VAT, amount-in-words and a clean A4 print layout — no server needed.

**Suggested price:** $19 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Invoices and clients |

## Features
- Invoices and quotations with automatic numbering (INV/QTN)
- Per-line discounts, extra discount and editable VAT
- Amount written out in Arabic words automatically
- A4 preview before printing, clean print output
- Clients with per-client statements
- Partial payments with automatic status (draft/sent/partial/paid)
- One-click quote to invoice conversion
- Logo, company details, tax number and payment info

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
