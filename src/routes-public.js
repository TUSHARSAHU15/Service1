/* Auth, public catalog, customer bookings and vendor APIs */
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./db');
const h = require('./helpers');

const router = express.Router();

function normPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  return d;
}
function buildMe(user) {
  const vendor = user.role === 'vendor' ? db.get('SELECT * FROM vendors WHERE user_id=?', [user.id]) : null;
  const settings = h.getSettings();
  return {
    id: user.id, role: user.role, name: user.name, phone: user.phone, area: user.area, verified: !!user.verified,
    vendor: vendor ? {
      id: vendor.id, shop_name: vendor.shop_name, category: vendor.category, category_name: h.categoryMeta(vendor.category).name,
      owner_name: vendor.owner_name, area: vendor.area, verified: !!vendor.verified, open: !!vendor.open, rating: Number(vendor.rating), rating_count: Number(vendor.rating_count)
    } : null,
    settings: { city: settings.city, platform_fee: settings.platform_fee }
  };
}

/* ---------- auth ---------- */
router.post('/auth/register', (req, res) => {
  const b = req.body || {};
  const role = b.role === 'vendor' ? 'vendor' : 'customer';
  const phone = normPhone(b.phone);
  if (!h.PHONE_RE.test(phone)) throw h.bad('Sahi 10 digit mobile number likhein');
  if (!b.password || String(b.password).length < 6) throw h.bad('Password kam se kam 6 characters ka ho');
  const name = String(b.name || b.owner_name || '').trim();
  if (name.length < 2) throw h.bad('Apna naam likhein');
  if (db.get('SELECT id FROM users WHERE phone=?', [phone])) throw new h.HttpError(409, 'Is number se account pehle se hai. Login karein.');
  const area = h.validArea(b.area);
  let shopName = '', category = '';
  if (role === 'vendor') {
    shopName = String(b.shop_name || '').trim();
    category = String(b.category || '');
    if (shopName.length < 2) throw h.bad('Dukaan ka naam likhein');
    if (!h.validCategory(category)) throw h.bad('Apna kaam/service chunein');
  }
  const now = new Date().toISOString();
  const hash = bcrypt.hashSync(String(b.password), 8);
  const userId = db.insert('INSERT INTO users(role,name,phone,password_hash,area,verified,created_at) VALUES(?,?,?,?,?,?,?)',
    [role, name, phone, hash, area, role === 'customer' ? 1 : 1, now]);
  if (role === 'vendor') {
    const ref = h.areaCoords(area);
    const seed = Number(phone.slice(-3)) || 123;
    const dLat = 0.002 + (seed % 5) * 0.0012;
    const dLng = 0.002 + ((seed >> 1) % 5) * 0.0012;
    const vid = db.insert(`INSERT INTO vendors(user_id,shop_name,category,owner_name,phone,area,lat,lng,about,image,verified,open,rating,rating_count,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,'',0,1,0,0,?)`,
      [userId, shopName, category, name, phone, area, +(ref.lat + dLat).toFixed(6), +(ref.lng + dLng).toFixed(6), b.about ? String(b.about).slice(0, 400) : '', now]);
    (db.STARTER_SERVICES[category] || []).forEach(s => {
      db.run('INSERT INTO services(vendor_id,name,name_hi,price,unit,active) VALUES(?,?,?,?,?,1)', [vid, s[0], s[1], s[2], s[3]]);
    });
    if (category === 'krishi') {
      db.KRISHI_RATES.forEach(r => db.run('INSERT OR IGNORE INTO vendor_rates(vendor_id,name,name_hi,price,unit) VALUES(?,?,?,?,?)', [vid, r.name, r.name_hi, r.price, r.unit]));
    }
  }
  const user = db.get('SELECT id, role, name, phone, area, verified FROM users WHERE id=?', [userId]);
  h.createSession(res, userId);
  res.status(201).json({ user: buildMe(user) });
});

router.post('/auth/login', (req, res) => {
  const b = req.body || {};
  const phone = normPhone(b.phone);
  if (!h.PHONE_RE.test(phone) || !b.password) throw h.bad('Mobile number aur password bharein');
  const row = db.get('SELECT * FROM users WHERE phone=?', [phone]);
  if (!row || !bcrypt.compareSync(String(b.password), row.password_hash)) throw new h.HttpError(401, 'Mobile number ya password galat hai');
  h.createSession(res, row.id);
  res.json({ user: buildMe(row) });
});

router.post('/auth/logout', (req, res) => {
  h.destroySession(req, res);
  res.json({ ok: true });
});

router.get('/auth/me', (req, res) => {
  res.json({ user: req.user ? buildMe(req.user) : null });
});

router.patch('/auth/area', h.requireRole('customer'), (req, res) => {
  const area = String((req.body || {}).area || '');
  if (!db.AREAS.some(a => a.name === area)) throw h.bad('Sahi area chunein');
  db.run('UPDATE users SET area=? WHERE id=?', [area, req.user.id]);
  res.json({ ok: true, area });
});

/* ---------- meta ---------- */
router.get('/meta', (req, res) => {
  const settings = h.getSettings();
  res.json({
    categories: db.CATEGORIES.map(c => ({ ...c })),
    areas: db.AREAS.map(a => a.name),
    time_slots: h.TIME_SLOTS,
    city: settings.city,
    platform_fee: settings.platform_fee
  });
});

/* ---------- public vendors ---------- */
router.get('/vendors', (req, res) => {
  const area = h.validArea(req.query.area || (req.user && req.user.area) || 'Chichola');
  const range = Math.max(0.5, Math.min(10, Number(req.query.range) || 3));
  const category = req.query.category && h.validCategory(req.query.category) ? req.query.category : null;
  const q = String(req.query.q || '').trim().toLowerCase();
  const rows = db.all(`SELECT * FROM vendors WHERE verified=1 AND open=1 ${category ? 'AND category=?' : ''}`, category ? [category] : []);
  const list = rows.map(v => {
    const services = db.all('SELECT id,name,name_hi,price,unit FROM services WHERE vendor_id=? AND active=1 ORDER BY id', [v.id]).map(h.mapService);
    return h.mapVendorPublic(v, area, { services, min_price: Math.min(...services.map(s => s.price), 0) });
  }).filter(v => v.distance_raw <= range && (!category || v.category === category))
    .filter(v => !q || v.shop_name.toLowerCase().includes(q) || v.category_name.toLowerCase().includes(q) || v.services.some(s => s.name.toLowerCase().includes(q)));
  list.sort((a, b) => b.rating - a.rating || a.distance_raw - b.distance_raw);
  res.json({ area, range, category, count: list.length, vendors: list });
});

router.get('/vendors/:id', (req, res) => {
  const v = db.get('SELECT * FROM vendors WHERE id=?', [req.params.id]);
  if (!v) throw h.notFound('Mistri nahi mila');
  const isAdmin = req.user && req.user.role === 'admin';
  const isOwner = req.user && req.user.role === 'vendor' && req.user.id === v.user_id;
  if (!v.verified && !isAdmin && !isOwner) throw h.notFound('Mistri nahi mila');
  const area = h.validArea(req.query.area || (req.user && req.user.area) || 'Chichola');
  const services = db.all('SELECT id,name,name_hi,price,unit FROM services WHERE vendor_id=? AND active=1 ORDER BY id', [v.id]).map(h.mapService);
  const reviews = db.all(`SELECT r.rating, r.comment, r.created_at, u.name AS customer_name FROM reviews r JOIN users u ON u.id=r.customer_id WHERE r.vendor_id=? ORDER BY r.created_at DESC LIMIT 12`, [v.id])
    .map(r => ({ rating: r.rating, comment: r.comment, created_at: r.created_at, customer_name: r.customer_name }));
  res.json({ vendor: h.mapVendorPublic(v, area, { services, reviews }) });
});

/* ---------- customer bookings ---------- */
router.post('/bookings', h.requireRole('customer'), (req, res) => {
  const b = req.body || {};
  const vendor = db.get('SELECT * FROM vendors WHERE id=?', [Number(b.vendor_id)]);
  if (!vendor || !vendor.verified || !vendor.open) throw h.notFound('Ye mistri abhi available nahi hai');
  if (!Array.isArray(b.items) || !b.items.length) throw h.bad('Kam se kam ek kaam chunein');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date || ''))) throw h.bad('Sahi tarikh chunein');
  const today = db.dayStr(0);
  if (String(b.date) < today) throw h.bad('Beeti hui tarikh par booking nahi ho sakti');
  if (!h.TIME_SLOTS.includes(b.time)) throw h.bad('Sahi samay chunein');
  const problem = String(b.problem || '').trim().slice(0, 500);
  const merged = new Map();
  for (const it of b.items) {
    const svc = db.get('SELECT * FROM services WHERE id=? AND vendor_id=? AND active=1', [Number(it.service_id), vendor.id]);
    if (!svc) throw h.bad('Chuni hui service is mistri ke paas nahi hai');
    const qty = Math.max(1, Math.min(99, Math.floor(Number(it.qty) || 1)));
    merged.set(svc.id, { svc, qty: Math.min(99, (merged.get(svc.id)?.qty || 0) + qty) });
  }
  const items = [...merged.values()];
  const subtotal = items.reduce((s, x) => s + Number(x.svc.price) * x.qty, 0);
  const settings = h.getSettings();
  const fee = settings.platform_fee;
  const total = Math.round((subtotal + fee) * 100) / 100;
  const totalQty = items.reduce((s, x) => s + x.qty, 0);
  const eta = h.baseEta(totalQty, vendor.category);
  const now = new Date().toISOString();
  const code = h.newBookingCode();
  const bookingId = db.insert(`INSERT INTO bookings(code,customer_id,vendor_id,category,status,date,time,problem,subtotal,platform_fee,total,commission_pct,eta_minutes,quote_amount,quote_mins,quote_msg,payment_status,created_at,updated_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [code, req.user.id, vendor.id, vendor.category, 'new', b.date, b.time, problem, subtotal, fee, total, settings.commission_pct, eta, total, eta, '', 'unpaid', now, now]);
  items.forEach(x => db.run('INSERT INTO booking_items(booking_id,service_id,name,price,qty,unit) VALUES(?,?,?,?,?,?)',
    [bookingId, x.svc.id, x.svc.name, Number(x.svc.price), x.qty, x.svc.unit || 'job']));
  res.status(201).json({ booking: h.getBookingDetail(bookingId) });
});

router.get('/bookings', h.requireRole('customer'), (req, res) => {
  const rows = db.all('SELECT * FROM bookings WHERE customer_id=? ORDER BY created_at DESC, id DESC', [req.user.id]);
  res.json({ bookings: rows.map(r => h.mapBooking(r)) });
});

router.get('/bookings/:id', h.requireAuth, (req, res) => {
  const row = h.getBookingRow(Number(req.params.id));
  if (!row) throw h.notFound('Booking nahi mili');
  let opts = {};
  if (req.user.role === 'customer' && row.customer_id !== req.user.id) throw h.forbidden();
  if (req.user.role === 'vendor') {
    const v = db.get('SELECT id FROM vendors WHERE user_id=?', [req.user.id]);
    if (!v || v.id !== row.vendor_id) throw h.forbidden();
    opts = { forVendor: true };
  }
  if (req.user.role === 'admin') opts = { forAdmin: true };
  res.json({ booking: h.getBookingDetail(row.id, opts) });
});

function customerAction(req, res, allowed, fn) {
  const row = h.getOwnedBooking(req, Number(req.params.id), { customer: true });
  if (!allowed.includes(row.status)) throw h.bad('Is stage par ye action nahi ho sakta');
  fn(row);
  res.json({ booking: h.getBookingDetail(row.id) });
}

router.post('/bookings/:id/approve-quote', h.requireRole('customer'), (req, res) => {
  customerAction(req, res, ['quoted'], row => {
    const now = new Date().toISOString();
    const amount = row.quote_amount == null ? row.total : Number(row.quote_amount);
    const mins = row.quote_mins == null ? row.eta_minutes : Number(row.quote_mins);
    db.run(`UPDATE bookings SET total=?, eta_minutes=?, status='accepted', updated_at=? WHERE id=?`, [amount, mins, now, row.id]);
  });
});
router.post('/bookings/:id/decline-quote', h.requireRole('customer'), (req, res) => {
  customerAction(req, res, ['quoted'], row => {
    const now = new Date().toISOString();
    db.run(`UPDATE bookings SET status='new', quote_amount=total, quote_mins=eta_minutes, quote_msg='', updated_at=? WHERE id=?`, [now, row.id]);
  });
});
router.post('/bookings/:id/cancel', h.requireRole('customer'), (req, res) => {
  customerAction(req, res, ['new', 'quoted', 'accepted'], row => {
    db.run(`UPDATE bookings SET status='cancelled', updated_at=? WHERE id=?`, [new Date().toISOString(), row.id]);
  });
});
router.post('/bookings/:id/pay', h.requireRole('customer'), (req, res) => {
  customerAction(req, res, ['payment_pending'], row => h.completePayment(row, 'upi'));
});
router.post('/bookings/:id/review', h.requireRole('customer'), (req, res) => {
  const row = h.getOwnedBooking(req, Number(req.params.id), { customer: true });
  if (row.status !== 'completed') throw h.bad('Review kaam poora hone ke baad de sakte hain');
  if (db.get('SELECT id FROM reviews WHERE booking_id=?', [row.id])) throw h.bad('Is booking ka review pehle diya ja chuka hai');
  const rating = Math.max(1, Math.min(5, Math.round(Number(req.body.rating) || 0)));
  if (!rating) throw h.bad('1 se 5 star chunein');
  const comment = String(req.body.comment || '').trim().slice(0, 500);
  db.insert('INSERT INTO reviews(booking_id,vendor_id,customer_id,rating,comment,created_at) VALUES(?,?,?,?,?,?)', [row.id, row.vendor_id, req.user.id, rating, comment, new Date().toISOString()]);
  const v = db.get('SELECT rating, rating_count FROM vendors WHERE id=?', [row.vendor_id]);
  const newCount = Number(v.rating_count) + 1;
  const newRating = Math.round(((Number(v.rating) * Number(v.rating_count) + rating) / newCount) * 10) / 10;
  db.run('UPDATE vendors SET rating=?, rating_count=? WHERE id=?', [newRating, newCount, row.vendor_id]);
  res.status(201).json({ booking: h.getBookingDetail(row.id) });
});
router.post('/bookings/:id/dispute', h.requireAuth, (req, res) => {
  const row = h.getBookingRow(Number(req.params.id));
  if (!row) throw h.notFound('Booking nahi mili');
  if (req.user.role === 'customer' && row.customer_id !== req.user.id) throw h.forbidden();
  if (req.user.role === 'vendor') {
    const v = db.get('SELECT id FROM vendors WHERE user_id=?', [req.user.id]);
    if (!v || v.id !== row.vendor_id) throw h.forbidden();
  }
  const subject = String(req.body.subject || '').trim().slice(0, 400);
  if (subject.length < 5) throw h.bad('Problem ke bare me likhein');
  const code = h.newDisputeCode();
  db.insert('INSERT INTO disputes(code,booking_id,raised_by,subject,status,created_at) VALUES(?,?,?,?,?,?)', [code, row.id, req.user.id, subject, 'open', new Date().toISOString()]);
  res.status(201).json({ code, ok: true });
});

/* ---------- vendor app ---------- */
const vendorRouter = express.Router();
vendorRouter.use(h.requireRole('vendor'));

function myVendor(req) {
  const v = db.get('SELECT * FROM vendors WHERE user_id=?', [req.user.id]);
  if (!v) throw h.notFound('Vendor profile nahi mila');
  return v;
}

vendorRouter.get('/overview', (req, res) => {
  const v = myVendor(req);
  const bookings = db.all('SELECT * FROM bookings WHERE vendor_id=?', [v.id]);
  const payouts = db.all('SELECT * FROM payouts WHERE vendor_id=?', [v.id]);
  const services = db.all('SELECT id,name,name_hi,price,unit FROM services WHERE vendor_id=? AND active=1 ORDER BY id', [v.id]).map(h.mapService);
  const stats = {
    new_count: bookings.filter(b => b.status === 'new').length,
    active_count: bookings.filter(b => ['accepted', 'on_the_way', 'payment_pending'].includes(b.status)).length,
    completed_count: bookings.filter(b => b.status === 'completed').length,
    earned_total: payouts.reduce((s, p) => s + Number(p.amount), 0),
    pending_payout: payouts.filter(p => p.status === 'pending').reduce((s, p) => s + Number(p.amount), 0),
    paid_out: payouts.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0)
  };
  res.json({ vendor: h.mapVendorPublic(v, v.area, { services }), rates: h.vendorRates(v), stats });
});

vendorRouter.get('/bookings', (req, res) => {
  const v = myVendor(req);
  const rows = db.all('SELECT * FROM bookings WHERE vendor_id=? ORDER BY created_at DESC, id DESC', [v.id]);
  res.json({ bookings: rows.map(r => h.mapBooking(r, { forVendor: true })) });
});

vendorRouter.post('/bookings/:id/:action', (req, res) => {
  const v = myVendor(req);
  const row = h.getOwnedBooking(req, Number(req.params.id), { vendor: true });
  const action = req.params.action;
  const now = new Date().toISOString();
  const b = req.body || {};
  const num = (x, min, max, fallback) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n * 100) / 100));
  };
  if (action === 'accept') {
    if (row.status !== 'new') throw h.bad('Ye booking ab accept nahi ho sakti');
    const amount = num(b.amount ?? row.quote_amount ?? row.total, 0, 1000000, Number(row.total));
    const mins = Math.round(num(b.eta_minutes ?? row.quote_mins ?? row.eta_minutes, 10, 480, row.eta_minutes));
    const msg = String(b.message ?? row.quote_msg ?? '').trim().slice(0, 300);
    db.run(`UPDATE bookings SET status='accepted', total=?, quote_amount=?, quote_mins=?, eta_minutes=?, quote_msg=?, updated_at=? WHERE id=?`, [amount, amount, mins, mins, msg, now, row.id]);
  } else if (action === 'quote') {
    if (row.status !== 'new') throw h.bad('Quote sirf nayi booking par bhej sakte hain');
    const amount = num(b.amount, 0, 1000000, NaN);
    const mins = Math.round(num(b.eta_minutes, 10, 480, NaN));
    if (!Number.isFinite(amount) || !Number.isFinite(mins)) throw h.bad('Sahi amount aur samay likhein');
    const msg = String(b.message || '').trim().slice(0, 300);
    db.run(`UPDATE bookings SET status='quoted', quote_amount=?, quote_mins=?, quote_msg=?, updated_at=? WHERE id=?`, [amount, mins, msg, now, row.id]);
  } else if (action === 'withdraw-quote') {
    if (row.status !== 'quoted') throw h.bad('Koi quote pending nahi hai');
    db.run(`UPDATE bookings SET status='new', updated_at=? WHERE id=?`, [now, row.id]);
  } else if (action === 'reject') {
    if (row.status !== 'new') throw h.bad('Ab reject nahi kar sakte');
    db.run(`UPDATE bookings SET status='rejected', updated_at=? WHERE id=?`, [now, row.id]);
  } else if (action === 'start') {
    if (row.status !== 'accepted') throw h.bad('Booking pehle accept karein');
    db.run(`UPDATE bookings SET status='on_the_way', updated_at=? WHERE id=?`, [now, row.id]);
  } else if (action === 'complete') {
    if (row.status !== 'on_the_way') throw h.bad('Pehle On the Way karein');
    db.run(`UPDATE bookings SET status='payment_pending', updated_at=? WHERE id=?`, [now, row.id]);
  } else if (action === 'collect-payment') {
    if (row.status !== 'payment_pending') throw h.bad('Payment ka time abhi nahi aaya');
    const fresh = h.getBookingRow(row.id);
    h.completePayment(fresh, b.method === 'upi' ? 'upi' : 'cash');
  } else {
    throw h.notFound('Action nahi mila');
  }
  res.json({ booking: h.getBookingDetail(row.id, { forVendor: true }) });
});

vendorRouter.get('/rates', (req, res) => {
  const v = myVendor(req);
  res.json({ category: v.category, rates: h.vendorRates(v) });
});
vendorRouter.put('/rates', (req, res) => {
  const v = myVendor(req);
  const rates = req.body && req.body.rates;
  if (!Array.isArray(rates)) throw h.bad('Rates list bhejein');
  if (v.category === 'krishi') {
    for (const r of rates) {
      const price = Number(r.price);
      if (!Number.isFinite(price) || price < 0 || price > 1000000) throw h.bad('Sahi rate likhein');
      if (r.id) {
        const own = db.get('SELECT id FROM vendor_rates WHERE id=? AND vendor_id=?', [Number(r.id), v.id]);
        if (!own) throw h.forbidden();
        db.run('UPDATE vendor_rates SET price=? WHERE id=?', [price, own.id]);
      }
    }
  } else {
    for (const r of rates) {
      const price = Number(r.price);
      if (!Number.isFinite(price) || price < 0 || price > 1000000) throw h.bad('Sahi rate likhein');
      if (r.id) {
        const own = db.get('SELECT id FROM services WHERE id=? AND vendor_id=?', [Number(r.id), v.id]);
        if (!own) throw h.forbidden();
        db.run('UPDATE services SET price=? WHERE id=?', [price, own.id]);
      }
    }
  }
  res.json({ category: v.category, rates: h.vendorRates(v) });
});

vendorRouter.get('/earnings', (req, res) => {
  const v = myVendor(req);
  const payouts = db.all(`SELECT p.*, b.code AS booking_code, b.date AS service_date, b.time AS service_time, u.name AS customer_name
    FROM payouts p JOIN bookings b ON b.id=p.booking_id JOIN users u ON u.id=b.customer_id
    WHERE p.vendor_id=? ORDER BY p.created_at DESC`, [v.id]);
  const list = payouts.map(p => ({ id: p.id, amount: Number(p.amount), commission: Number(p.commission), status: p.status, method: p.method, created_at: p.created_at, paid_at: p.paid_at, booking_code: p.booking_code, customer_name: p.customer_name }));
  res.json({
    list,
    totals: {
      earned: list.reduce((s, p) => s + p.amount, 0),
      pending: list.filter(p => p.status === 'pending').reduce((s, p) => s + p.amount, 0),
      paid_out: list.filter(p => p.status === 'paid').reduce((s, p) => s + p.amount, 0),
      completed_jobs: list.length
    }
  });
});

vendorRouter.patch('/profile', (req, res) => {
  const v = myVendor(req);
  const b = req.body || {};
  if (typeof b.open === 'boolean') db.run('UPDATE vendors SET open=? WHERE id=?', [b.open ? 1 : 0, v.id]);
  if (typeof b.about === 'string') db.run('UPDATE vendors SET about=? WHERE id=?', [b.about.trim().slice(0, 500), v.id]);
  res.json({ ok: true });
});

router.use('/vendor', vendorRouter);

module.exports = router;
