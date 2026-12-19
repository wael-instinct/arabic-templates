# Certificate Verify

Issue A4 certificates with a verification QR and a public verification page.

**Suggested price:** $24 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Certificates admin |
| `verify.html` | Public verification page |

## Features
- 3 certificate templates (gold/dark/teal) with logo and signature
- Single or bulk issuing from a list of names
- Unique code plus QR for every certificate
- Public verification page (verify.html) by code or QR scan
- Print-ready A4 landscape output
- CSV export of all certificates and verification links
- Offline verification on the same device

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
