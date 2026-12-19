# Mawaeed Booking

Arabic appointment booking PWA that runs with no server: services, working hours, clash-free slots, a public booking page and WhatsApp reminders.

**Suggested price:** $24 — **Version:** 1.0.0 — **License:** single end product commercial use (see LICENSE.md)

## Files
| File | Description |
|---|---|
| `index.html` | Admin dashboard |
| `book.html` | Customer booking page |

## Features
- Dashboard with today's bookings, next appointment and attendance rate
- Fast booking with automatic free-slot generation and clash prevention
- Public booking page (book.html) your customers can use on mobile
- One-tap WhatsApp confirmation plus .ics calendar file
- Printable day sheet and a QR code for your booking link
- Services, prices, durations and per-day working hours
- CSV export, JSON backup and restore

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
