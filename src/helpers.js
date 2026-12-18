/* Shared server helpers: auth, sessions, pricing, serializers */
const crypto = require('crypto');
const db = require('./db');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const bad = (msg) => new HttpError(400, msg);
const notFound = (msg = 'Record nahi mila') => new HttpError(404, msg);
const forbidden = (msg = 'Aapko iska adhikaar nahi hai') => new HttpError(403, msg);

const TIME_SLOTS = ['8:00 AM', '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '4:00 PM', '6:00 PM', '7:30 PM'];
const PHONE_RE = /^[6-9]\d{9}$/;

function hashToken(t) { return crypto.createHash('sha256').update(t).digest('hex'); }
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[decodeURIComponent(p.slice(0, i).trim())] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = new Date();
  const exp = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  db.run('DELETE FROM sessions WHERE expires_at < ?', [now.toISOString()]);
  db.run('INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES(?,?,?,?)', [hashToken(token), userId, now.toISOString(), exp.toISOString()]);
  res.setHeader('Set-Cookie', `am_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 24 * 3600}`);
}
function destroySession(req, res) {
  const token = parseCookies(req).am_session;
  if (token) db.run('DELETE FROM sessions WHERE token_hash=?', [hashToken(token)]);
  res.setHeader('Set-Cookie', 'am_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
}
function currentUser(req) {
  const token = parseCookies(req).am_session;
  if (!token) return null;
  const h = hashToken(token);
  const row = db.get(`SELECT u.id AS id, u.role, u.name, u.phone, u.email, u.area, u.verified, u.created_at AS joined_at, s.expires_at
                      FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash=?`, [h]);
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.run('DELETE FROM sessions WHERE token_hash=?', [h]);
    return null;
  }
  const { expires_at, ...user } = row;
  return user;
}
function attachUser(req, res, next) {
  try { req.user = currentUser(req); } catch (e) { req.user = null; }
  next();
}
function requireAuth(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Pehle login karein'));
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new HttpError(401, 'Pehle login karein'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Is role ke liye permission nahi hai'));
    next();
  };
}

/* ---------- settings ---------- */
function getSettings() {
  const rows = db.all('SELECT key, value FROM settings');
  const s = {};
  rows.forEach(r => { s[r.key] = r.value; });
  return {
    commission_pct: Number(s.commission_pct) || 0,
    platform_fee: Number(s.platform_fee) || 0,
    city: s.city || 'Bhilai, Chhattisgarh',
    brand_name: s.brand_name || 'Apna Mistri'
  };
}
function setSetting(key, value) {
  db.run('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', [key, String(value)]);
}

/* ---------- geo / categories ---------- */
function haversineKm(a, b, c, d) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLat = rad(c - a), dLng = rad(d - b);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
function areaCoords(name) { return db.AREAS.find(a => a.name === name) || db.AREAS[0]; }
function categoryMeta(key) { return db.CATEGORIES.find(c => c.key === key) || { key, name: key, hi: '', icon: 'wrench', label: 'mistri' }; }
function validArea(name) { return db.AREAS.some(a => a.name === name) ? name : 'Chichola'; }
function validCategory(key) { return db.CATEGORIES.some(c => c.key === key); }
function vendorDistance(v, areaName) {
  const ref = areaCoords(areaName);
  return haversineKm(ref.lat, ref.lng, v.lat, v.lng);
}

/* ---------- vendor / service mapping ---------- */
function mapService(s) { return { id: s.id, name: s.name, name_hi: s.name_hi || '', price: Number(s.price), unit: s.unit || 'job', active: !!s.active }; }
function mapVendorPublic(v, areaName, extra = {}) {
  const dist = vendorDistance(v, areaName);
  const cat = categoryMeta(v.category);
  return {
    id: v.id, shop_name: v.shop_name, category: v.category, category_name: cat.name, category_hi: cat.hi, category_icon: cat.icon,
    owner_name: v.owner_name, area: v.area, about: v.about || '', image: v.image || null, verified: !!v.verified, open: !!v.open,
    rating: Number(v.rating) || 0, rating_count: Number(v.rating_count) || 0,
    distance_km: Math.round(dist * 10) / 10, distance_raw: dist, ...extra
  };
}
function vendorRates(vendor) {
  if (vendor.category === 'krishi') {
    return db.all('SELECT id, name, name_hi, price, unit FROM vendor_rates WHERE vendor_id=? ORDER BY id', [vendor.id])
      .map(r => ({ id: r.id, name: r.name, name_hi: r.name_hi || '', price: Number(r.price), unit: r.unit || 'hour' }));
  }
  return db.all('SELECT id, name, name_hi, price, unit FROM services WHERE vendor_id=? AND active=1 ORDER BY id', [vendor.id])
    .map(s => ({ id: s.id, name: s.name, name_hi: s.name_hi || '', price: Number(s.price), unit: s.unit || 'job' }));
}

/* ---------- bookings ---------- */
function baseEta(qty, category) {
  if (category === 'krishi') return 90;
  return qty <= 1 ? 30 : qty === 2 ? 45 : 60;
}
function newBookingCode() {
  for (let i = 0; i < 20; i++) {
    const code = 'AM-' + Math.floor(10000 + Math.random() * 89999);
    if (!db.get('SELECT id FROM bookings WHERE code=?', [code])) return code;
  }
  return 'AM-' + Date.now().toString().slice(-6);
}
function newDisputeCode() {
  for (let i = 0; i < 20; i++) {
    const code = 'DSP-' + Math.floor(2000 + Math.random() * 7999);
    if (!db.get('SELECT id FROM disputes WHERE code=?', [code])) return code;
  }
  return 'DSP-' + Date.now().toString().slice(-5);
}
function bookingItems(bookingId) {
  return db.all('SELECT id, service_id, name, price, qty, unit FROM booking_items WHERE booking_id=? ORDER BY id', [bookingId])
    .map(i => ({ ...i, price: Number(i.price), qty: Number(i.qty) }));
}
function mapBooking(row, opts = {}) {
  const vendor = db.get('SELECT * FROM vendors WHERE id=?', [row.vendor_id]);
  const customer = db.get('SELECT id, name, area, phone FROM users WHERE id=?', [row.customer_id]);
  const cat = categoryMeta(row.category);
  const commissionAmount = Math.round(Number(row.total) * Number(row.commission_pct) / 100);
  const review = db.get('SELECT id, rating, comment, created_at FROM reviews WHERE booking_id=?', [row.id]);
  const out = {
    id: row.id, code: row.code, status: row.status, payment_status: row.payment_status, payment_method: row.payment_method || null, paid_at: row.paid_at || null,
    date: row.date, time: row.time, problem: row.problem || '', subtotal: Number(row.subtotal), platform_fee: Number(row.platform_fee), total: Number(row.total),
    commission_pct: Number(row.commission_pct), commission_amount: commissionAmount, vendor_payout: Math.max(0, Number(row.total) - commissionAmount),
    eta_minutes: Number(row.eta_minutes), quote_amount: row.quote_amount == null ? null : Number(row.quote_amount), quote_mins: row.quote_mins == null ? null : Number(row.quote_mins), quote_msg: row.quote_msg || '',
    category: row.category, category_name: cat.name, category_icon: cat.icon, items: bookingItems(row.id),
    created_at: row.created_at, updated_at: row.updated_at,
    vendor: vendor ? { id: vendor.id, shop_name: vendor.shop_name, category: vendor.category, category_icon: categoryMeta(vendor.category).icon, area: vendor.area, image: vendor.image, rating: Number(vendor.rating), rating_count: Number(vendor.rating_count), owner_name: vendor.owner_name } : null,
    customer: customer ? { id: customer.id, name: customer.name, area: customer.area } : null,
    reviewed: !!review, review: review || null
  };
  if (opts.forVendor && vendor && customer) {
    out.customer = { id: customer.id, name: customer.name, area: customer.area, distance_km: Math.round(haversineKm(areaCoords(customer.area).lat, areaCoords(customer.area).lng, vendor.lat, vendor.lng) * 10) / 10 };
  }
  if (opts.forAdmin) {
    out.customer = customer ? { id: customer.id, name: customer.name, area: customer.area, phone: customer.phone } : null;
  }
  return out;
}
function getBookingRow(id) { return db.get('SELECT * FROM bookings WHERE id=?', [id]); }
function getBookingDetail(id, opts = {}) {
  const row = getBookingRow(id);
  if (!row) throw notFound('Booking nahi mili');
  return mapBooking(row, opts);
}
function getOwnedBooking(req, id, { customer = false, vendor = false } = {}) {
  const row = getBookingRow(id);
  if (!row) throw notFound('Booking nahi mili');
  if (req.user.role === 'admin') return row;
  if (customer) {
    if (row.customer_id !== req.user.id) throw forbidden();
    return row;
  }
  if (vendor) {
    const v = db.get('SELECT id FROM vendors WHERE user_id=?', [req.user.id]);
    if (!v || v.id !== row.vendor_id) throw forbidden();
    return row;
  }
  return row;
}
function ensurePayoutForBooking(row, method) {
  const existing = db.get('SELECT id FROM payouts WHERE booking_id=?', [row.id]);
  if (existing) return existing.id;
  const commission = Math.round(Number(row.total) * Number(row.commission_pct) / 100);
  return db.insert('INSERT INTO payouts(vendor_id,booking_id,amount,commission,status,method,created_at) VALUES(?,?,?,?,?,?,?)',
    [row.vendor_id, row.id, Number(row.total) - commission, commission, 'pending', method || 'upi', new Date().toISOString()]);
}
function completePayment(row, method) {
  const now = new Date().toISOString();
  db.run(`UPDATE bookings SET status='completed', payment_status='paid', payment_method=?, paid_at=?, updated_at=? WHERE id=?`, [method, now, now, row.id]);
  db.run('UPDATE payouts SET method=? WHERE booking_id=? AND status=?', [method, row.id, 'pending']);
  ensurePayoutForBooking(row, method);
}
function customerAreaOf(user) { return validArea(user.area || 'Chichola'); }

module.exports = {
  HttpError, bad, notFound, forbidden, TIME_SLOTS, PHONE_RE, hashToken, parseCookies, createSession, destroySession, attachUser, requireAuth, requireRole,
  getSettings, setSetting, haversineKm, areaCoords, categoryMeta, validArea, validCategory, vendorDistance, mapService, mapVendorPublic, vendorRates,
  baseEta, newBookingCode, newDisputeCode, bookingItems, mapBooking, getBookingRow, getBookingDetail, getOwnedBooking, ensurePayoutForBooking, completePayment, customerAreaOf
};
