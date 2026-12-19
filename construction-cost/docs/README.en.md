# Construction Cost

Construction cost calculator: BOQ items, overhead, profit, VAT, price per m² and printable BOQ.

**Suggested price:** $19 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Cost estimation |

## Features
- BOQ items with quantity, unit price and category
- Editable overhead, profit and VAT percentages
- Automatic totals and price per square metre
- Price library for quick item insertion
- Printable quotation/BOQ with signatures
- Duplicate a whole project for a variation
- CSV export of projects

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
