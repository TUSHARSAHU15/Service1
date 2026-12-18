/* End-to-end API test for the complete Apna Mistri system (uses a temporary DB) */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = 3987;
const TMP = path.join(os.tmpdir(), 'apna-mistri-test-' + process.pid);
process.env.DATA_DIR = TMP;
process.env.PORT = String(PORT);
const { start } = require('../server');
const BASE = `http://127.0.0.1:${PORT}`;

class Client {
  constructor() { this.cookie = ''; }
  async req(method, p, body, expected) {
    const headers = { 'Content-Type': 'application/json' };
    if (this.cookie) headers.Cookie = this.cookie;
    const res = await fetch(BASE + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const sc = res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie')].filter(Boolean);
    for (const c of sc) {
      const m = /am_session=([^;]*)/.exec(c);
      if (m) this.cookie = m[1] ? 'am_session=' + m[1] : '';
    }
    const text = await res.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    if (expected && res.status !== expected) throw new Error(`${method} ${p} → expected ${expected}, got ${res.status}: ${text.slice(0, 400)}`);
    return { status: res.status, data, text, headers: res.headers };
  }
  get(p, expected) { return this.req('GET', p, undefined, expected); }
  post(p, body, expected) { return this.req('POST', p, body || {}, expected); }
  put(p, body, expected) { return this.req('PUT', p, body || {}, expected); }
  patch(p, body, expected) { return this.req('PATCH', p, body || {}, expected); }
}
let checks = 0;
function ok(cond, msg) { checks++; assert.ok(cond, msg); }
function eq(a, b, msg) { checks++; assert.deepStrictEqual(a, b, msg); }
function tomorrow() { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  const server = await start();
  try {
    const anon = new Client();
    const meta = (await anon.get('/api/meta', 200)).data;
    eq(meta.categories.length, 5, '5 categories');
    eq(meta.areas.length, 5, '5 areas');

    await anon.get('/api/vendor/bookings', 401);
    await anon.get('/api/admin/dashboard', 401);

    // --- customer login ---
    const cust = new Client();
    const bad = await cust.post('/api/auth/login', { phone: '9000000002', password: 'wrong' }, 401);
    ok(bad.data.error, 'wrong password gives error');
    const me = (await cust.post('/api/auth/login', { phone: '9000000002', password: 'demo123' }, 200)).data.user;
    eq(me.role, 'customer', 'customer role');

    // --- catalog ---
    const bikes = (await cust.get('/api/vendors?category=bike&range=5', 200)).data;
    eq(bikes.count, 3, 'three verified bike vendors in 5 km from Shivaji Nagar');
    const rahul = bikes.vendors.find(v => v.shop_name === 'Rahul Bike Repair');
    ok(rahul, 'Rahul visible');
    ok(rahul.distance_km > 0 && rahul.distance_km <= 5, 'distance computed');
    ok(rahul.services.length === 5, 'Rahul has 5 services');
    const rahulDetail = (await cust.get('/api/vendors/' + rahul.id, 200)).data.vendor;
    ok(rahulDetail.reviews.length >= 3, 'Rahul has reviews');
    // customer can change area
    const areaRes = (await cust.patch('/api/auth/area', { area: 'Chichola' }, 200)).data;
    eq(areaRes.area, 'Chichola', 'customer area updated');
    await cust.patch('/api/auth/area', { area: 'Not An Area' }, 400);
    await cust.patch('/api/auth/area', { area: 'Shivaji Nagar' }, 200);
    const puncture = rahul.services.find(s => s.name === 'Puncture');
    const full = rahul.services.find(s => s.name === 'Full Service');

    // --- booking create ---
    const created = (await cust.post('/api/bookings', { vendor_id: rahul.id, items: [{ service_id: puncture.id }, { service_id: full.id }], date: tomorrow(), time: '11:00 AM', problem: 'Rear tyre puncture' }, 201)).data.booking;
    eq(created.status, 'new', 'booking starts new');
    eq(created.total, 300, 'total 300');
    eq(created.eta_minutes, 45, 'eta 45');
    eq(created.payment_status, 'unpaid', 'unpaid');
    ok(/^AM-\d+$/.test(created.code), 'booking code');
    ok(created.vendor.phone === undefined, 'vendor phone hidden from customer');
    const b1 = created.id;

    // invalid booking
    await cust.post('/api/bookings', { vendor_id: rahul.id, items: [], date: tomorrow(), time: '11:00 AM' }, 400);
    await cust.post('/api/bookings', { vendor_id: rahul.id, items: [{ service_id: puncture.id }], date: '2020-01-01', time: '11:00 AM' }, 400);
    // admin-only route blocked for customer
    await cust.get('/api/admin/dashboard', 403);

    // --- admin dashboard sees live booking ---
    const admin = new Client();
    await admin.post('/api/auth/login', { phone: '9000000001', password: 'admin123' }, 200);
    const d0 = (await admin.get('/api/admin/dashboard', 200)).data;
    eq(d0.stats.verified_partners, 8, '8 verified partners');
    eq(d0.stats.pending_partners, 2, '2 pending partners');
    ok(d0.recent.some(b => b.code === created.code), 'new booking visible in admin recent');
    ok(d0.stats.total_bookings >= 9, 'admin counts live booking');

    // --- vendor Rahul: quote ---
    const vend = new Client();
    await vend.post('/api/auth/login', { phone: '9000000003', password: 'demo123' }, 200);
    const vlist = (await vend.get('/api/vendor/bookings', 200)).data.bookings;
    const vb = vlist.find(b => b.id === b1);
    ok(vb, 'vendor sees booking');
    ok(vb.customer.phone === undefined, 'customer phone hidden from vendor');
    ok(vb.customer.name === 'Rumlal Shori', 'vendor sees customer name');
    // other vendor cannot touch this booking
    const otherVendor = new Client();
    await otherVendor.post('/api/auth/login', { phone: '9000000004', password: 'demo123' }, 200);
    await otherVendor.post(`/api/vendor/bookings/${b1}/accept`, {}, 403);

    const q = (await vend.post(`/api/vendor/bookings/${b1}/quote`, { amount: 320, eta_minutes: 50, message: 'Engine check bhi karna hoga' }, 200)).data.booking;
    eq(q.status, 'quoted', 'status quoted');
    eq(q.quote_amount, 320, 'quote amount stored');
    await vend.post(`/api/vendor/bookings/${b1}/quote`, { amount: 320, eta_minutes: 50 }, 400); // cannot re-quote quoted

    // customer approves quote
    const before = (await cust.get('/api/bookings', 200)).data.bookings;
    ok(before.find(b => b.id === b1).status === 'quoted', 'customer sees quoted');
    const ap = (await cust.post(`/api/bookings/${b1}/approve-quote`, {}, 200)).data.booking;
    eq(ap.status, 'accepted', 'quote approval accepts booking');
    eq(ap.total, 320, 'total updated from quote');
    eq(ap.eta_minutes, 50, 'eta updated from quote');

    // vendor job flow
    await vend.post(`/api/vendor/bookings/${b1}/complete`, {}, 400); // not on the way yet
    eq((await vend.post(`/api/vendor/bookings/${b1}/start`, {}, 200)).data.booking.status, 'on_the_way', 'on the way');
    const done = (await vend.post(`/api/vendor/bookings/${b1}/complete`, {}, 200)).data.booking;
    eq(done.status, 'payment_pending', 'job done awaits payment');

    // pay via UPI (customer)
    const paid = (await cust.post(`/api/bookings/${b1}/pay`, {}, 200)).data.booking;
    eq(paid.status, 'completed', 'payment completes booking');
    eq(paid.payment_status, 'paid', 'payment status paid');
    eq(paid.payment_method, 'upi', 'method upi');
    eq(paid.commission_amount, 32, 'commission 10% = 32');
    eq(paid.vendor_payout, 288, 'vendor payout 288');

    // review
    await cust.post(`/api/bookings/${b1}/review`, { rating: 5, comment: 'Bahut acchi service' }, 201);
    await cust.post(`/api/bookings/${b1}/review`, { rating: 4, comment: 'Again' }, 400);
    const reviewed = (await cust.get(`/api/bookings/${b1}`, 200)).data.booking;
    ok(reviewed.reviewed && reviewed.review.rating === 5, 'review saved on booking');

    // dispute
    const disp = (await cust.post(`/api/bookings/${b1}/dispute`, { subject: 'Test dispute — extra charge' }, 201)).data;
    ok(disp.code.startsWith('DSP-'), 'dispute created');

    // admin disputes
    const ds = (await admin.get('/api/admin/disputes', 200)).data.disputes;
    const myDisp = ds.find(d => d.code === disp.code);
    ok(myDisp && myDisp.status === 'open', 'admin sees dispute');
    await admin.post(`/api/admin/disputes/${myDisp.id}/resolve`, { resolution: 'Customer ko ₹20 refund diya' }, 200);
    const ds2 = (await admin.get('/api/admin/disputes', 200)).data.disputes;
    eq(ds2.find(d => d.code === disp.code).status, 'resolved', 'dispute resolved');

    // --- payouts ---
    const po = (await admin.get('/api/admin/payouts', 200)).data;
    ok(po.summary.pending_amount >= 288, 'payout pending includes 288');
    const readyCount = po.summary.pending_count;
    const run = (await admin.post('/api/admin/payouts/run', {}, 200)).data;
    eq(run.count, readyCount, 'all pending payouts processed');
    eq((await admin.get('/api/admin/payouts', 200)).data.summary.pending_count, 0, 'no pending payouts left');

    // vendor earnings after payout
    const earn = (await vend.get('/api/vendor/earnings', 200)).data;
    ok(earn.list.some(p => p.booking_code === created.code && p.amount === 288 && p.status === 'paid'), 'vendor earnings shows paid 288');

    // --- admin settings: commission + platform fee ---
    const s1 = (await admin.put('/api/admin/settings', { commission_pct: 15, platform_fee: 20 }, 200)).data.settings;
    eq(s1.commission_pct, 15, 'commission updated to 15');
    eq(s1.platform_fee, 20, 'platform fee updated to 20');
    await admin.put('/api/admin/settings', { commission_pct: 60, platform_fee: 20 }, 400);

    // second booking (Suresh plumbing) with new fee + commission
    const plumbers = (await cust.get('/api/vendors?category=plumber&range=5', 200)).data.vendors;
    const suresh = plumbers.find(v => v.shop_name === 'Suresh Plumbing Services');
    const nal = suresh.services.find(s => s.name === 'Nal Repair');
    const tanki = suresh.services.find(s => s.name === 'Tanki Safai');
    const b2 = (await cust.post('/api/bookings', { vendor_id: suresh.id, items: [{ service_id: nal.id }, { service_id: tanki.id }], date: tomorrow(), time: '2:00 PM', problem: 'Nal leak' }, 201)).data.booking;
    eq(b2.subtotal, 380, 'subtotal 380');
    eq(b2.platform_fee, 20, 'fee 20');
    eq(b2.total, 400, 'total 400 incl fee');
    eq(b2.commission_pct, 15, 'commission pct snapshotted');

    // vendor Suresh accepts directly with custom amount and completes, collects cash
    await otherVendor.post(`/api/vendor/bookings/${b2.id}/accept`, { amount: 400, eta_minutes: 40 }, 200);
    await otherVendor.post(`/api/vendor/bookings/${b2.id}/start`, {}, 200);
    await otherVendor.post(`/api/vendor/bookings/${b2.id}/complete`, {}, 200);
    const cash = (await otherVendor.post(`/api/vendor/bookings/${b2.id}/collect-payment`, { method: 'cash' }, 200)).data.booking;
    eq(cash.status, 'completed', 'cash collect completes booking');
    eq(cash.payment_method, 'cash', 'cash method');
    eq(cash.commission_amount, 60, '15% of 400 = 60');
    eq(cash.vendor_payout, 340, 'vendor payout 340');

    // --- vendor rates ---
    const rBefore = (await otherVendor.get('/api/vendor/rates', 200)).data.rates;
    const nalRate = rBefore.find(r => r.name === 'Nal Repair');
    await otherVendor.put('/api/vendor/rates', { rates: [{ id: nalRate.id, price: 90 }] }, 200);
    const rAfter = (await otherVendor.get('/api/vendor/rates', 200)).data.rates;
    eq(rAfter.find(r => r.name === 'Nal Repair').price, 90, 'vendor rate updated');
    const custView = (await cust.get('/api/vendors/' + suresh.id, 200)).data.vendor;
    eq(custView.services.find(s => s.name === 'Nal Repair').price, 90, 'customer sees new rate');
    await otherVendor.put('/api/vendor/rates', { rates: [{ id: 999999, price: 10 }] }, 403);

    // krishi rates + calculator data
    const kisan = new Client();
    await kisan.post('/api/auth/login', { phone: '9000000005', password: 'demo123' }, 200);
    const kRates = (await kisan.get('/api/vendor/rates', 200)).data.rates;
    eq(kRates.length, 5, 'krishi has 5 hourly rates');
    const jutai = kRates.find(r => r.name === 'Jutai');
    await kisan.put('/api/vendor/rates', { rates: [{ id: jutai.id, price: 850 }] }, 200);
    eq((await kisan.get('/api/vendor/rates', 200)).data.rates.find(r => r.name === 'Jutai').price, 850, 'krishi rate updated');

    // --- admin service price control ---
    const svcList = (await admin.get('/api/admin/services?q=Puncture', 200)).data.services;
    const rahulPuncture = svcList.find(s => s.shop_name === 'Rahul Bike Repair');
    await admin.patch('/api/admin/services/' + rahulPuncture.id, { price: 60 }, 200);
    eq((await cust.get('/api/vendors/' + rahul.id, 200)).data.vendor.services.find(s => s.name === 'Puncture').price, 60, 'admin price change reflects for customers');

    // --- vendor registration + admin verification ---
    const newV = new Client();
    const regV = (await newV.post('/api/auth/register', { role: 'vendor', name: 'Krishna Yadav', shop_name: 'Krishna Cooler Repair', category: 'electrician', area: 'Chichola', phone: '9123456780', password: 'test123' }, 201)).data.user;
    eq(regV.role, 'vendor', 'vendor registered');
    eq(regV.vendor.verified, false, 'new vendor pending verification');
    const newVendorId = regV.vendor.id;
    await newV.post('/api/auth/register', { role: 'vendor', name: 'Dup', shop_name: 'Dup Shop', category: 'electrician', area: 'Chichola', phone: '9123456780', password: 'test123' }, 409);
    const eBefore = (await cust.get('/api/vendors?category=electrician&range=5', 200)).data;
    ok(!eBefore.vendors.some(v => v.shop_name === 'Krishna Cooler Repair'), 'pending vendor not listed publicly');
    const adminV = (await admin.get('/api/admin/users?type=vendors&q=Krishna', 200)).data.users;
    eq(adminV.length, 1, 'admin finds pending vendor');
    await admin.patch(`/api/admin/users/vendors/${newVendorId}/verify`, { verified: true }, 200);
    const eAfter = (await cust.get('/api/vendors?category=electrician&range=5', 200)).data.vendors;
    ok(eAfter.some(v => v.shop_name === 'Krishna Cooler Repair'), 'verified vendor now listed');
    const newVBookings = (await newV.get('/api/vendor/bookings', 200)).data.bookings;
    eq(newVBookings.length, 0, 'new vendor has no bookings yet');
    const newVDetail = (await cust.get('/api/vendors/' + newVendorId, 200)).data.vendor;
    ok(newVDetail.services.length === 4, 'new vendor got starter services');

    // --- customer registration + cancel + cash-flow with new customer ---
    const newC = new Client();
    const regC = (await newC.post('/api/auth/register', { role: 'customer', name: 'Priya Sahu', phone: '9123456781', password: 'test123', area: 'Nehru Nagar' }, 201)).data.user;
    eq(regC.role, 'customer', 'customer registered');
    const newVendorsForCat = (await newC.get('/api/vendors?category=electrician&range=5', 200)).data.vendors;
    const krishna = newVendorsForCat.find(v => v.shop_name === 'Krishna Cooler Repair');
    ok(krishna, 'new customer sees new vendor');
    const b3 = (await newC.post('/api/bookings', { vendor_id: krishna.id, items: [{ service_id: krishna.services[0].id }], date: tomorrow(), time: '9:00 AM', problem: 'Cooler kharab hai' }, 201)).data.booking;
    const cancelled = (await newC.post(`/api/bookings/${b3.id}/cancel`, {}, 200)).data.booking;
    eq(cancelled.status, 'cancelled', 'customer can cancel new booking');
    const adminNew = (await admin.get('/api/admin/bookings?status=new', 200)).data.bookings;
    ok(!adminNew.some(b => b.id === b3.id), 'cancelled booking not in active list');
    // customer verification toggle
    const adminC = (await admin.get('/api/admin/users?type=customers&q=Priya', 200)).data.users;
    eq(adminC.length, 1, 'admin finds new customer');
    await admin.patch(`/api/admin/users/customers/${adminC[0].id}/verify`, { verified: false }, 200);
    eq((await admin.get('/api/admin/users?type=customers&q=Priya', 200)).data.users[0].verified, false, 'customer unverified');
    await admin.patch(`/api/admin/users/customers/${adminC[0].id}/verify`, { verified: true }, 200);
    eq((await admin.get('/api/admin/users?type=customers&q=Priya', 200)).data.users[0].verified, true, 'customer verified again');

    // --- reports & real exports ---
    const rep = (await admin.get('/api/admin/reports', 200)).data;
    ok(rep.totals.gmv > 0 && rep.totals.commission > 0, 'report totals');
    eq(rep.series.length, 7, '7-day series');
    ok(rep.category_mix.length >= 3, 'category mix populated');
    ok(rep.top_services.length > 0 && rep.top_partners.length > 0, 'top lists populated');
    const csv = await admin.get('/api/admin/export/bookings', 200);
    ok(String(csv.headers.get('content-type')).includes('text/csv'), 'csv content type');
    ok(csv.text.includes('Booking Code') && csv.text.includes(created.code), 'bookings csv has live booking');
    const csv2 = await admin.get('/api/admin/export/analytics', 200);
    ok(csv2.text.includes('Analytics Report'), 'analytics csv');
    const csv3 = await admin.get('/api/admin/export/payouts', 200);
    ok(csv3.text.includes('Payout ID'), 'payouts csv');
    await cust.get('/api/admin/export/bookings', 403);

    // --- vendor profile toggle ---
    await vend.patch('/api/vendor/profile', { open: false, about: 'Aaj band hai' }, 200);
    const bikesAfterClose = (await cust.get('/api/vendors?category=bike&range=5', 200)).data.vendors;
    ok(!bikesAfterClose.some(v => v.id === rahul.id), 'closed shop hidden from customers');
    await vend.patch('/api/vendor/profile', { open: true }, 200);

    // logout
    await cust.post('/api/auth/logout', {}, 200);
    eq((await cust.get('/api/auth/me', 200)).data.user, null, 'logout clears session');
    await cust.get('/api/bookings', 401);

    // persistence file exists
    const dbFile = path.join(TMP, 'apna-mistri.sqlite');
    ok(fs.existsSync(dbFile) && fs.statSync(dbFile).size > 10000, 'sqlite file persisted');

    console.log(`ALL API TESTS PASSED (${checks} checks)`);
  } finally {
    server.close();
    setTimeout(() => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch {} process.exit(0); }, 150);
  }
})().catch(err => { console.error('API TEST FAILED:', err.message); console.error(err.stack); process.exit(1); });
