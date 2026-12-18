# Apna Mistri — Complete System

Apna Mistri is a local services marketplace for Bhilai, Chhattisgarh. It has three connected apps on one server and one database:

- **Customer App** — find verified mistri, book a service, approve a custom quote, track the job, pay and give a review.
- **Dukaan Wala App** (vendor) — register a shop, get verified by Admin, accept or reject bookings, send quotes, set rates, collect payment and see earnings.
- **Admin Panel** — manage and verify users, see all bookings and disputes, control commission/fee and service prices, process vendor payouts, view reports and download CSV files.

All three apps use the same live data. A booking made in the Customer App appears in the Dukaan Wala App and in the Admin Panel. A rate changed by Admin or by a vendor appears in the Customer App.

## Start the system

```bash
npm install
npm start
```

Then open **http://127.0.0.1:3000** in a browser.

- Node.js 20 or newer is needed.
- The database file is created at `data/apna-mistri.sqlite` on first start with seed data.
- To reset all data, stop the server, delete `data/apna-mistri.sqlite`, and start again.
- Use a different port with `PORT=4000 npm start` (Git Bash) or `set PORT=4000 && npm start` (cmd).

## Demo accounts

| Role | Name | Mobile | Password |
|---|---|---|---|
| Customer | Rumlal Shori | 9000000002 | demo123 |
| Dukaan Wala (Bike) | Rahul Bike Repair | 9000000003 | demo123 |
| Dukaan Wala (Plumber) | Suresh Plumbing Services | 9000000004 | demo123 |
| Dukaan Wala (Krishi) | Tractor Malik Ramesh Patel | 9000000005 | demo123 |
| Admin | Apna Mistri Admin | 9000000001 | admin123 |

The login screen has one-click buttons for these demo accounts. You can also register a new Customer or a new Dukaan Wala. A new vendor stays **pending** until Admin verifies it. After verification it appears in the Customer App.

## Main flows

### Booking lifecycle

```
new ──(vendor quote)──▶ quoted ──(customer approves)──▶ accepted ──▶ on_the_way ──▶ payment_pending ──▶ completed
 │                         │
 ├─(vendor accepts)────────┘
 ├─(vendor rejects)──▶ rejected
 └─(customer cancels)─▶ cancelled
```

- Customer creates a booking with services, date, time and problem. Total = services + platform fee. The vendor's phone is never sent to the Customer App, and the customer's phone is never sent to the vendor app.
- Vendor can accept the booking with an edited amount and time, or send a custom quote.
- Customer sees the quote and can approve or decline it. Approving sets the new amount and time.
- Vendor marks **On the Way**, then **Kaam Poora** (work done). The booking becomes `payment_pending`.
- Customer pays with UPI (simulated) in the app, or the vendor marks UPI/Cash received. The booking becomes `completed` and paid, and a vendor payout entry is created.
- Customer can review a completed booking. The vendor rating updates with the new review.
- Customer or vendor can raise a dispute on a booking. Admin resolves it from the Bookings tab.

### Money rules

- **Commission %** — Admin sets it in Pricing & Payout. It is copied to each new booking at creation time. Commission = total × commission %.
- **Platform fee** — Admin sets a flat fee added to the customer bill for new bookings. Default is ₹0 (launch offer).
- **Vendor payout** — customer payment − commission. Payment creates a `pending` payout. Admin clicks **Payouts Process Karein** to mark all pending payouts as `paid`. Vendor sees this in the Earnings tab.
- Payout amounts and commission use the rate stored on the booking, so old bookings do not change when Admin changes rules.

### Admin controls

- **Overview** — total bookings, GMV, commission, verified partners, 7-day booking value chart, category mix, recent bookings, pending partner verification and open disputes.
- **Manage Users** — Customers and Dukaan Wala tabs. Verify or unverify. Unverified vendors are hidden from customers and cannot receive new bookings. Search by name, phone, area or category.
- **Bookings** — filter by status, search, see fees/commission/payment mode, and resolve disputes with a written resolution.
- **Pricing & Payout** — change commission %, platform fee, individual service prices, and process payouts.
- **Reports** — GMV, average ticket, category mix, top services, top partners and payment split. Three real CSV downloads: Bookings, Payouts, Analytics.

### Dukaan Wala extras

- **Open / Closed** toggle in Support tab. A closed shop is hidden from customers.
- **Rates** tab updates the vendor's services. Customer App shows the new price immediately.
- **Krishi payment calculator** — for Krishi vendors, enter minutes and choose a service; amount = (minutes ÷ 60) × hourly rate. The rate list is stored in the database. “Payment Hisaab Copy Karein” copies the calculation text.
- New vendor registration creates starter services for the chosen category and adds the shop as unverified.

### Customer extras

- Change area from the Home header or Help tab. Vendor lists and search use distance from the selected area and the chosen range (3, 5 or 10 km).
- Search by shop name or service name (for example “Puncture”).
- Approve/decline quotes, cancel before work starts, pay after work, review and raise a dispute.

## Project structure

```
server.js                 Express server: static files, API routes, error handler
src/db.js                 SQLite schema, seed data and helpers (sql.js)
src/helpers.js            Sessions, auth middleware, pricing, serializers
src/routes-public.js      Auth, meta, vendors, customer bookings, vendor APIs
src/routes-admin.js       Admin APIs, reports and CSV exports
public/
  index.html              App shell and SVG icons
  styles.css, extra.css   Base and phone/admin styles
  auth.css                Login, register, forms and small additions
  motion.css              Modern animations and micro-interactions for app, auth and Admin
  motion.js               Button ripple ink and auth pointer glow
  app.js                  Auth, Customer App, Dukaan Wala App, navigation
  admin.js                Admin Panel rendering and actions
tests/api-flow.js         End-to-end API test (temporary database)
assets/                   Shop and tractor images
prototype/                Earlier single-file interactive demo (not used by the server)
```

## API overview

All routes are under `/api`. Session uses an HttpOnly cookie (`am_session`).

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/area`
- **Public**: `GET /meta`, `GET /vendors`, `GET /vendors/:id`
- **Customer**: `POST /bookings`, `GET /bookings`, `GET /bookings/:id`, `POST /bookings/:id/approve-quote`, `POST /bookings/:id/decline-quote`, `POST /bookings/:id/cancel`, `POST /bookings/:id/pay`, `POST /bookings/:id/review`, `POST /bookings/:id/dispute`
- **Vendor**: `GET /vendor/overview`, `GET /vendor/bookings`, `POST /vendor/bookings/:id/:action` (accept, quote, withdraw-quote, reject, start, complete, collect-payment), `GET/PUT /vendor/rates`, `GET /vendor/earnings`, `PATCH /vendor/profile`
- **Admin**: `GET /admin/dashboard`, `GET /admin/users`, `PATCH /admin/users/:type/:id/verify`, `GET /admin/bookings`, `GET /admin/disputes`, `POST /admin/disputes/:id/resolve`, `GET/PUT /admin/settings`, `GET /admin/services`, `PATCH /admin/services/:id`, `GET /admin/payouts`, `POST /admin/payouts/run`, `GET /admin/reports`, `GET /admin/export/:type` (bookings, payouts, analytics)

## Tests

```bash
npm test
```

This starts the server on a temporary port and temporary database, then checks 84 assertions across all roles: login and access control, vendor listing, booking creation, quotes, accept/start/complete, UPI and cash payment, reviews, disputes, settings, price changes, vendor rates, Krishi rates, payout processing, registration and verification, CSV exports, area change and persistence.

The UI was also checked with headless Chrome (Playwright): 43 browser checks across Customer, Dukaan Wala and Admin with no JavaScript errors. A second Playwright pass checked 27 motion points: screen slide transitions, staggered cards, button ripple, chart bar growth, Admin intro replay control and reduced-motion mode.

## Modern animations

Animations are on every screen: Customer App, Dukaan Wala App, login/register and Admin Panel.

- **Phone apps**: forward, back and up screen transitions; staggered cards when lists load; animated booking timeline dots, quote glow, ticking price totals, button ripple ink, button sheen and hover lift.
- **Auth screen**: animated background orbs, staggered hero and form entrance, pointer glow on the hero and a sheen sweep on the main button.
- **Admin Panel**: one-time shell intro, animated stat cards, growing chart bars and category fills, row and table stagger, live badge pulse, report number pop, button ripple.
- **Reduced motion**: when the OS has `prefers-reduced-motion: reduce`, all animations and ripple effects are turned off. The layout and all functions stay the same.
- **No blocked clicks**: button and card entrances end at the normal resting position, so hover lift, clicks and all flows work the same.

## Current limits (v1)

This is a complete working system for one server and local SQLite, not a production deployment. Known limits:

- **Payments are simulated.** UPI payment marks the booking paid in the database. No real payment gateway (Razorpay, PhonePe, etc.) is connected, and no real money moves.
- **Hidden number calling, WhatsApp and support call buttons are placeholders.** They show a message but do not start a phone call or send a message, because no telephony/SMS provider is connected. Phone numbers are truly hidden between customer and vendor in the API.
- **Payout settlement is simulated.** Admin marks payouts as paid; no bank/UPI transfer is sent.
- **No login OTP, password reset or email verification.** Password login uses bcrypt hashes and server-side sessions stored in SQLite.
- **Single city setup.** Areas and coordinates are fixed for Bhilai. Distance uses straight-line (haversine) distance, not road distance.
- **No file uploads.** Vendor images are the bundled sample images or an icon.
- **Not hardened for the public internet.** Use HTTPS, rate limiting, secure cookies and a production database before a real launch.
