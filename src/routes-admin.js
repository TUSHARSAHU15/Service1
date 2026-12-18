/* Admin panel APIs: users, verification, bookings, pricing, payouts, reports, exports */
const express = require('express');
const db = require('./db');
const h = require('./helpers');

const router = express.Router();
router.use(h.requireRole('admin'));

const localKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const isBillable = (b) => !['rejected', 'cancelled'].includes(b.status);

function allBookingsRaw() { return db.all('SELECT * FROM bookings ORDER BY created_at DESC, id DESC'); }
function allPayoutsRaw() { return db.all('SELECT * FROM payouts ORDER BY created_at DESC, id DESC'); }
function money(n) { return Math.round(Number(n) * 100) / 100; }

function buildSeries(valid) {
  const out = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const key = localKey(d);
    const rows = valid.filter(b => localKey(new Date(b.created_at)) === key);
    out.push({ date: key, label: DAY_LABELS[d.getDay()], bookings: rows.length, value: money(rows.reduce((s, b) => s + Number(b.total), 0)) });
  }
  return out;
}
function buildCategoryMix(valid) {
  return db.CATEGORIES.map(c => {
    const rows = valid.filter(b => b.category === c.key);
    return { category: c.key, name: c.name, hi: c.hi, icon: c.icon, bookings: rows.length, value: money(rows.reduce((s, b) => s + Number(b.total), 0)) };
  }).filter(c => c.bookings > 0);
}

/* ---------- dashboard ---------- */
router.get('/dashboard', (req, res) => {
  const bookings = allBookingsRaw();
  const valid = bookings.filter(isBillable);
  const payouts = allPayoutsRaw();
  const customers = db.get("SELECT COUNT(*) AS n FROM users WHERE role='customer'").n;
  const verifiedPartners = db.get('SELECT COUNT(*) AS n FROM vendors WHERE verified=1').n;
  const pendingPartners = db.get('SELECT COUNT(*) AS n FROM vendors WHERE verified=0').n;
  const pendingPayout = payouts.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount), 0);
  const commission = payouts.reduce((s, p) => s + Number(p.commission), 0);
  const gmv = valid.reduce((s, b) => s + Number(b.total), 0);
  const stats = {
    total_bookings: valid.length,
    gmv: money(gmv),
    commission: money(commission),
    completed_jobs: valid.filter(b => b.payment_status === 'paid').length,
    customers,
    verified_partners: verifiedPartners,
    pending_partners: pendingPartners,
    active_users: customers + verifiedPartners,
    payout_pending: money(pendingPayout),
    open_disputes: db.get("SELECT COUNT(*) AS n FROM disputes WHERE status='open'").n,
    platform_fees: money(valid.reduce((s, b) => s + Number(b.platform_fee), 0))
  };
  const recent = bookings.slice(0, 6).map(r => {
    const d = h.mapBooking(r, { forAdmin: true });
    return d;
  });
  const pendingVendors = db.all(`SELECT v.id, v.shop_name, v.owner_name, v.category, v.area, v.created_at FROM vendors v WHERE v.verified=0 ORDER BY v.created_at DESC`)
    .map(v => ({ ...v, category_name: h.categoryMeta(v.category).name }));
  const openDisputes = db.all(`SELECT d.id, d.code, d.subject, d.created_at, u.name AS raised_by_name, u.role AS raised_by_role
    FROM disputes d JOIN users u ON u.id=d.raised_by WHERE d.status='open' ORDER BY d.created_at DESC LIMIT 5`);
  res.json({
    stats, recent, pending_vendors: pendingVendors, open_disputes_list: openDisputes,
    series: buildSeries(valid), category_mix: buildCategoryMix(valid),
    settings: h.getSettings()
  });
});

/* ---------- users ---------- */
router.get('/users', (req, res) => {
  const type = req.query.type === 'vendors' ? 'vendors' : 'customers';
  const q = String(req.query.q || '').trim().toLowerCase();
  if (type === 'customers') {
    let rows = db.all(`SELECT u.id, u.name, u.phone, u.area, u.verified, u.created_at,
        (SELECT COUNT(*) FROM bookings b WHERE b.customer_id=u.id AND b.status NOT IN ('rejected','cancelled')) AS bookings,
        (SELECT COALESCE(SUM(b.total),0) FROM bookings b WHERE b.customer_id=u.id AND b.payment_status='paid') AS spent
      FROM users u WHERE u.role='customer' ORDER BY u.id`);
    if (q) rows = rows.filter(u => (u.name + ' ' + u.phone + ' ' + u.area).toLowerCase().includes(q));
    rows = rows.map(u => ({ ...u, verified: !!u.verified, bookings: Number(u.bookings), spent: money(u.spent) }));
    return res.json({ type, users: rows });
  }
  let rows = db.all(`SELECT v.id, v.user_id, v.shop_name, v.owner_name, v.phone, v.category, v.area, v.verified, v.open, v.rating, v.rating_count, v.created_at,
      (SELECT COUNT(*) FROM bookings b WHERE b.vendor_id=v.id AND b.status NOT IN ('rejected','cancelled')) AS jobs,
      (SELECT COALESCE(SUM(p.amount),0) FROM payouts p WHERE p.vendor_id=v.id AND p.status='pending') AS pending_payout
    FROM vendors v ORDER BY v.verified ASC, v.id`);
  if (q) rows = rows.filter(v => (v.shop_name + ' ' + v.owner_name + ' ' + v.phone + ' ' + v.area).toLowerCase().includes(q));
  rows = rows.map(v => ({
    ...v, verified: !!v.verified, open: !!v.open, rating: Number(v.rating), rating_count: Number(v.rating_count),
    category_name: h.categoryMeta(v.category).name, jobs: Number(v.jobs), pending_payout: money(v.pending_payout)
  }));
  res.json({ type, users: rows });
});

router.patch('/users/:type/:id/verify', (req, res) => {
  const type = req.params.type;
  const id = Number(req.params.id);
  if (!['customers', 'vendors'].includes(type)) throw h.bad('Galat user type');
  const v = req.body && req.body.verified;
  if (typeof v !== 'boolean') throw h.bad('verified true ya false bhejein');
  if (type === 'customers') {
    const u = db.get("SELECT id FROM users WHERE id=? AND role='customer'", [id]);
    if (!u) throw h.notFound('Customer nahi mila');
    db.run('UPDATE users SET verified=? WHERE id=?', [v ? 1 : 0, id]);
  } else {
    const vendor = db.get('SELECT id FROM vendors WHERE id=?', [id]);
    if (!vendor) throw h.notFound('Vendor nahi mila');
    db.run('UPDATE vendors SET verified=? WHERE id=?', [v ? 1 : 0, id]);
  }
  res.json({ ok: true, verified: v });
});

/* ---------- bookings / disputes ---------- */
router.get('/bookings', (req, res) => {
  const status = String(req.query.status || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = allBookingsRaw();
  if (status !== 'all') {
    if (status === 'new') rows = rows.filter(b => b.status === 'new' || b.status === 'quoted');
    else rows = rows.filter(b => b.status === status);
  }
  let list = rows.map(r => h.mapBooking(r, { forAdmin: true }));
  if (q) list = list.filter(b => `${b.code} ${b.customer?.name || ''} ${b.vendor?.shop_name || ''} ${b.category_name} ${b.items.map(i => i.name).join(' ')}`.toLowerCase().includes(q));
  res.json({ bookings: list });
});

router.get('/disputes', (req, res) => {
  const rows = db.all(`SELECT d.*, b.code AS booking_code, u.name AS raised_by_name, u.role AS raised_by_role
    FROM disputes d LEFT JOIN bookings b ON b.id=d.booking_id JOIN users u ON u.id=d.raised_by
    ORDER BY (d.status='open') DESC, d.created_at DESC`);
  res.json({ disputes: rows.map(d => ({ ...d })) });
});
router.post('/disputes/:id/resolve', (req, res) => {
  const id = Number(req.params.id);
  const d = db.get('SELECT * FROM disputes WHERE id=?', [id]);
  if (!d) throw h.notFound('Dispute nahi mila');
  if (d.status === 'resolved') throw h.bad('Ye dispute pehle hi resolve ho chuka hai');
  const resolution = String((req.body || {}).resolution || '').trim().slice(0, 500);
  if (resolution.length < 2) throw h.bad('Resolution likhein');
  db.run("UPDATE disputes SET status='resolved', resolution=?, resolved_at=? WHERE id=?", [resolution, new Date().toISOString(), id]);
  res.json({ ok: true });
});

/* ---------- pricing & settings ---------- */
router.get('/settings', (req, res) => res.json({ settings: h.getSettings() }));
router.put('/settings', (req, res) => {
  const b = req.body || {};
  const commission = Number(b.commission_pct);
  const fee = Number(b.platform_fee);
  if (!Number.isFinite(commission) || commission < 0 || commission > 50) throw h.bad('Commission 0 se 50% ke beech rakhein');
  if (!Number.isFinite(fee) || fee < 0 || fee > 5000) throw h.bad('Platform fee 0 se 5000 ke beech rakhein');
  h.setSetting('commission_pct', Math.round(commission * 100) / 100);
  h.setSetting('platform_fee', Math.round(fee * 100) / 100);
  res.json({ settings: h.getSettings() });
});

router.get('/services', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = db.all(`SELECT s.id, s.vendor_id, s.name, s.name_hi, s.price, s.unit, s.active, v.shop_name, v.category, v.verified, v.area
    FROM services s JOIN vendors v ON v.id=s.vendor_id WHERE s.active=1 ORDER BY v.category, v.shop_name, s.id`);
  rows = rows.map(s => ({ ...s, price: Number(s.price), verified: !!s.verified, category_name: h.categoryMeta(s.category).name }));
  if (q) rows = rows.filter(s => `${s.name} ${s.shop_name} ${s.category_name}`.toLowerCase().includes(q));
  res.json({ services: rows });
});
router.patch('/services/:id', (req, res) => {
  const id = Number(req.params.id);
  const s = db.get('SELECT * FROM services WHERE id=?', [id]);
  if (!s) throw h.notFound('Service nahi mili');
  const price = Number((req.body || {}).price);
  if (!Number.isFinite(price) || price < 0 || price > 1000000) throw h.bad('Sahi price likhein');
  db.run('UPDATE services SET price=? WHERE id=?', [Math.round(price * 100) / 100, id]);
  res.json({ ok: true, price: Math.round(price * 100) / 100 });
});

/* ---------- payouts ---------- */
router.get('/payouts', (req, res) => {
  const payouts = db.all(`SELECT p.*, v.shop_name, v.owner_name, v.phone, v.category, b.code AS booking_code
    FROM payouts p JOIN vendors v ON v.id=p.vendor_id JOIN bookings b ON b.id=p.booking_id
    ORDER BY (p.status='pending') DESC, p.created_at DESC`);
  const list = payouts.map(p => ({ ...p, amount: Number(p.amount), commission: Number(p.commission), category_name: h.categoryMeta(p.category).name }));
  const summary = {
    pending_amount: money(list.filter(p => p.status === 'pending').reduce((s, p) => s + p.amount, 0)),
    pending_count: list.filter(p => p.status === 'pending').length,
    paid_amount: money(list.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0)),
    paid_count: list.filter(p => p.status === 'paid').length,
    commission_total: money(list.reduce((s, p) => s + p.commission, 0))
  };
  res.json({ summary, payouts: list });
});
router.post('/payouts/run', (req, res) => {
  const pending = db.all("SELECT id, amount FROM payouts WHERE status='pending'");
  if (!pending.length) return res.json({ count: 0, amount: 0, message: 'Koi pending payout nahi hai' });
  const now = new Date().toISOString();
  db.run("UPDATE payouts SET status='paid', paid_at=? WHERE status='pending'", [now]);
  res.json({ count: pending.length, amount: money(pending.reduce((s, p) => s + Number(p.amount), 0)), message: 'Payout process ho gaya' });
});

/* ---------- reports ---------- */
function reportData() {
  const bookings = allBookingsRaw();
  const valid = bookings.filter(isBillable);
  const payouts = allPayoutsRaw();
  const gmv = valid.reduce((s, b) => s + Number(b.total), 0);
  const paid = valid.filter(b => b.payment_status === 'paid');
  const itemMap = new Map();
  db.all(`SELECT bi.name, bi.price, bi.qty FROM booking_items bi JOIN bookings b ON b.id=bi.booking_id WHERE b.status NOT IN ('rejected','cancelled')`)
    .forEach(i => {
      const cur = itemMap.get(i.name) || { name: i.name, qty: 0, value: 0 };
      cur.qty += Number(i.qty); cur.value += Number(i.price) * Number(i.qty); itemMap.set(i.name, cur);
    });
  const top_services = [...itemMap.values()].map(x => ({ ...x, value: money(x.value) })).sort((a, b) => b.value - a.value).slice(0, 6);
  const partnerMap = new Map();
  valid.forEach(b => {
    const vendor = db.get('SELECT id, shop_name, rating FROM vendors WHERE id=?', [b.vendor_id]);
    if (!vendor) return;
    const cur = partnerMap.get(vendor.id) || { id: vendor.id, shop_name: vendor.shop_name, jobs: 0, value: 0, rating: Number(vendor.rating) };
    cur.jobs += 1; cur.value += Number(b.total); partnerMap.set(vendor.id, cur);
  });
  const top_partners = [...partnerMap.values()].map(p => ({ ...p, value: money(p.value) })).sort((a, b) => b.value - a.value).slice(0, 5);
  return {
    totals: {
      gmv: money(gmv), bookings: valid.length, paid_jobs: paid.length, avg_ticket: valid.length ? money(gmv / valid.length) : 0,
      commission: money(payouts.reduce((s, p) => s + Number(p.commission), 0)),
      payout_pending: money(payouts.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount), 0)),
      upi_jobs: paid.filter(b => b.payment_method === 'upi').length, cash_jobs: paid.filter(b => b.payment_method === 'cash').length
    },
    series: buildSeries(valid), category_mix: buildCategoryMix(valid), top_services, top_partners
  };
}
router.get('/reports', (req, res) => res.json(reportData()));

/* ---------- CSV exports ---------- */
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}
function toCsv(headers, rows) {
  return '\uFEFF' + [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
router.get('/export/:type', (req, res) => {
  const type = req.params.type;
  let csv = '', name = 'export.csv';
  if (type === 'bookings') {
    const rows = allBookingsRaw().map(r => h.mapBooking(r, { forAdmin: true }));
    csv = toCsv(['Booking Code', 'Customer', 'Customer Area', 'Dukaan Wala', 'Category', 'Status', 'Payment Status', 'Payment Method', 'Total (INR)', 'Platform Fee', 'Commission %', 'Commission (INR)', 'Vendor Payout (INR)', 'Service Date', 'Time', 'Created At'],
      rows.map(b => [b.code, b.customer?.name, b.customer?.area, b.vendor?.shop_name, b.category_name, b.status, b.payment_status, b.payment_method || '', b.total, b.platform_fee, b.commission_pct, b.commission_amount, b.vendor_payout, b.date, b.time, b.created_at]));
    name = 'apna-mistri-bookings.csv';
  } else if (type === 'payouts') {
    const rows = db.all(`SELECT p.*, v.shop_name, v.phone, v.category, b.code AS booking_code FROM payouts p JOIN vendors v ON v.id=p.vendor_id JOIN bookings b ON b.id=p.booking_id ORDER BY p.created_at DESC`);
    csv = toCsv(['Payout ID', 'Dukaan Wala', 'Phone', 'Category', 'Booking Code', 'Amount (INR)', 'Commission (INR)', 'Status', 'Method', 'Created At', 'Paid At'],
      rows.map(p => [p.id, p.shop_name, p.phone, h.categoryMeta(p.category).name, p.booking_code, p.amount, p.commission, p.status, p.method || '', p.created_at, p.paid_at || '']));
    name = 'apna-mistri-payouts.csv';
  } else if (type === 'analytics') {
    const r = reportData();
    const rows = [['GMV (INR)', r.totals.gmv], ['Valid Bookings', r.totals.bookings], ['Paid Jobs', r.totals.paid_jobs], ['Avg Ticket (INR)', r.totals.avg_ticket], ['Commission Earned (INR)', r.totals.commission], ['Pending Payouts (INR)', r.totals.payout_pending], ['UPI Jobs', r.totals.upi_jobs], ['Cash Jobs', r.totals.cash_jobs], [], ['Category', 'Bookings', 'Value (INR)'], ...r.category_mix.map(c => [c.name, c.bookings, c.value]), [], ['Service', 'Qty', 'Value (INR)'], ...r.top_services.map(s => [s.name, s.qty, s.value]), [], ['Dukaan Wala', 'Jobs', 'Value (INR)', 'Rating'], ...r.top_partners.map(p => [p.shop_name, p.jobs, p.value, p.rating])];
    csv = toCsv(['Analytics Report — Apna Mistri'], rows);
    name = 'apna-mistri-analytics.csv';
  } else throw h.notFound('Export type nahi mila');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(csv);
});

module.exports = router;
