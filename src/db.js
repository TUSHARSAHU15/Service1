/* Apna Mistri — SQLite storage (sql.js, file persisted after each write) */
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

// Vercel functions can only write to /tmp; local runs keep data/ in the project
const DEFAULT_DATA_DIR = process.env.VERCEL ? '/tmp/apna-mistri' : path.join(__dirname, '..', 'data');
const DATA_DIR = process.env.DATA_DIR || DEFAULT_DATA_DIR;
const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'apna-mistri.sqlite');

const AREAS = [
  { name: 'Chichola', lat: 21.2120, lng: 81.3650 },
  { name: 'Nehru Nagar', lat: 21.2030, lng: 81.3560 },
  { name: 'Shivaji Nagar', lat: 21.2190, lng: 81.3570 },
  { name: 'Junwani', lat: 21.2000, lng: 81.3730 },
  { name: 'Khempur', lat: 21.2230, lng: 81.3710 }
];

const CATEGORIES = [
  { key: 'bike', name: 'Bike Repair', hi: 'बाइक रिपेयर', icon: 'bike', label: 'bike mechanic' },
  { key: 'electrician', name: 'Electrician', hi: 'इलेक्ट्रिशियन', icon: 'bolt', label: 'electrician' },
  { key: 'plumber', name: 'Plumber', hi: 'प्लंबर', icon: 'drop', label: 'plumber' },
  { key: 'washing', name: 'Washing Machine', hi: 'वॉशिंग मशीन', icon: 'washer', label: 'washing machine expert' },
  { key: 'krishi', name: 'Krishi Seva', hi: 'कृषि सेवा', icon: 'leaf', label: 'kisan saathi' }
];

const KRISHI_RATES = [
  { name: 'Jutai', name_hi: 'जुताई', price: 800, unit: 'hour' },
  { name: 'Harvester', name_hi: 'फसल कटाई', price: 1200, unit: 'hour' },
  { name: 'Thresher', name_hi: 'दाना निकालना', price: 600, unit: 'hour' },
  { name: 'Minjai', name_hi: 'मिंजाई', price: 500, unit: 'hour' },
  { name: 'Anya', name_hi: 'अन्य काम', price: 400, unit: 'hour' }
];

const STARTER_SERVICES = {
  bike: [
    ['Puncture', 'पंचर', 50, 'job'], ['Full Service', 'फुल सर्विस', 250, 'job'],
    ['Engine Kaam', 'इंजन का काम', 300, 'job'], ['Chain Brake', 'चेन/ब्रेक', 100, 'job'],
    ['Battery Check', 'बैटरी चेक', 0, 'job']
  ],
  electrician: [['Pankha Repair', 'पंखा रिपेयर', 100, 'job'], ['Switch Board', 'स्विच बोर्ड', 80, 'job'], ['Wiring', 'वायरिंग', 200, 'job'], ['Basic Check', 'बेसिक चेक', 0, 'job']],
  plumber: [['Nal Repair', 'नल रिपेयर', 80, 'job'], ['Tanki Safai', 'टंकी सफाई', 300, 'job'], ['Pipe Leakage', 'पाइप लीकेज', 150, 'job'], ['Leak Check', 'लीक चेक', 0, 'job']],
  washing: [['Full Service', 'फुल सर्विस', 250, 'job'], ['Motor Repair', 'मोटर रिपेयर', 400, 'job'], ['Inspection', 'जांच', 0, 'job']],
  krishi: [['Jutai (Tractor)', 'जुताई – प्रति एकड़, डीजल सहित', 800, 'acre'], ['Harvester Seva', 'फसल कटाई – प्रति एकड़', 1200, 'acre'], ['Thresher Seva', 'दाना निकालना – प्रति एकड़', 500, 'acre'], ['Pump Repair', 'पंप रिपेयर', 350, 'job']]
};

let db = null;
let readyPromise = null;

function persist() {
  if (!db) return;
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, Buffer.from(db.export()));
  fs.renameSync(tmp, DB_FILE);
}
function all(sql, params = []) {
  const st = db.prepare(sql);
  try {
    st.bind(params);
    const rows = [];
    while (st.step()) rows.push(st.getAsObject());
    return rows;
  } finally { st.free(); }
}
function get(sql, params = []) { return all(sql, params)[0] || null; }
function run(sql, params = [], skipPersist = false) {
  db.run(sql, params);
  const changes = db.getRowsModified();
  if (!skipPersist) persist();
  return { changes };
}
function insert(sql, params = [], skipPersist = false) {
  db.run(sql, params);
  const id = get('SELECT last_insert_rowid() AS id').id;
  if (!skipPersist) persist();
  return id;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
  email TEXT, password_hash TEXT NOT NULL, area TEXT DEFAULT 'Chichola', verified INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vendors (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL UNIQUE, shop_name TEXT NOT NULL, category TEXT NOT NULL,
  owner_name TEXT NOT NULL, phone TEXT NOT NULL, area TEXT NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL,
  about TEXT DEFAULT '', image TEXT, verified INTEGER NOT NULL DEFAULT 0, open INTEGER NOT NULL DEFAULT 1,
  rating REAL NOT NULL DEFAULT 0, rating_count INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vendor_id INTEGER NOT NULL, name TEXT NOT NULL, name_hi TEXT,
  price REAL NOT NULL DEFAULT 0, unit TEXT NOT NULL DEFAULT 'job', active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, customer_id INTEGER NOT NULL, vendor_id INTEGER NOT NULL,
  category TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', date TEXT NOT NULL, time TEXT NOT NULL, problem TEXT DEFAULT '',
  subtotal REAL NOT NULL, platform_fee REAL NOT NULL DEFAULT 0, total REAL NOT NULL, commission_pct REAL NOT NULL DEFAULT 10,
  eta_minutes INTEGER NOT NULL DEFAULT 30, quote_amount REAL, quote_mins INTEGER, quote_msg TEXT DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'unpaid', payment_method TEXT, paid_at TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS booking_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL, service_id INTEGER, name TEXT NOT NULL,
  price REAL NOT NULL, qty INTEGER NOT NULL DEFAULT 1, unit TEXT NOT NULL DEFAULT 'job'
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER, vendor_id INTEGER NOT NULL, customer_id INTEGER NOT NULL,
  rating INTEGER NOT NULL, comment TEXT DEFAULT '', created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vendor_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vendor_id INTEGER NOT NULL, name TEXT NOT NULL, name_hi TEXT,
  price REAL NOT NULL, unit TEXT NOT NULL DEFAULT 'hour', UNIQUE(vendor_id, name)
);
CREATE TABLE IF NOT EXISTS disputes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, booking_id INTEGER, raised_by INTEGER NOT NULL,
  subject TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', resolution TEXT, created_at TEXT NOT NULL, resolved_at TEXT
);
CREATE TABLE IF NOT EXISTS payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vendor_id INTEGER NOT NULL, booking_id INTEGER UNIQUE, amount REAL NOT NULL,
  commission REAL NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'pending', method TEXT, created_at TEXT NOT NULL, paid_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_vendor ON bookings(vendor_id);
CREATE INDEX IF NOT EXISTS idx_services_vendor ON services(vendor_id);
`;

/* ---------- helpers for dates / seed ---------- */
const nowIso = () => new Date().toISOString();
function dayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}
function hoursAgo(h) { return new Date(Date.now() - h * 3600 * 1000).toISOString(); }
function isoAt(daysAgo, hour, minute = 0) {
  const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(hour, minute, 0, 0); return d.toISOString();
}
function areaCoords(area) { return AREAS.find(a => a.name === area) || AREAS[0]; }
function coordsNear(area, dLat, dLng) { const a = areaCoords(area); return { lat: +(a.lat + dLat).toFixed(6), lng: +(a.lng + dLng).toFixed(6) }; }

function seed() {
  if (get('SELECT COUNT(*) AS n FROM users').n > 0) return;
  const hashDemo = bcrypt.hashSync('demo123', 8);
  const hashAdmin = bcrypt.hashSync('admin123', 8);
  const now = nowIso();

  function addUser(role, name, phone, hash, area, verified) {
    return insert('INSERT INTO users(role,name,phone,password_hash,area,verified,created_at) VALUES(?,?,?,?,?,?,?)',
      [role, name, phone, hash, area, verified, now], true);
  }
  function addVendor({ userId, shop, category, owner, phone, area, dLat, dLng, verified, rating, ratingCount, about, image, services, rates }) {
    const c = coordsNear(area, dLat, dLng);
    const vid = insert(`INSERT INTO vendors(user_id,shop_name,category,owner_name,phone,area,lat,lng,about,image,verified,open,rating,rating_count,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)`, [userId, shop, category, owner, phone, area, c.lat, c.lng, about || '', image || null, verified, rating, ratingCount, now], true);
    (services || []).forEach(s => insert('INSERT INTO services(vendor_id,name,name_hi,price,unit,active) VALUES(?,?,?,?,?,1)', [vid, s[0], s[1], s[2], s[3]], true));
    if (category === 'krishi') {
      KRISHI_RATES.forEach(r => insert('INSERT INTO vendor_rates(vendor_id,name,name_hi,price,unit) VALUES(?,?,?,?,?)', [vid, r.name, r.name_hi, r.price, r.unit], true));
    }
    return vid;
  }

  // Admin
  const adminId = addUser('admin', 'Apna Mistri Admin', '9000000001', hashAdmin, 'Chichola', 1);

  // Customers
  const cust = {};
  cust.rumlal = addUser('customer', 'Rumlal Shori', '9000000002', hashDemo, 'Shivaji Nagar', 1);
  cust.anjali = addUser('customer', 'Anjali Sharma', '9000000006', hashDemo, 'Nehru Nagar', 1);
  cust.ramesh = addUser('customer', 'Ramesh Kumar', '9000000007', hashDemo, 'Chichola', 1);
  cust.mohan = addUser('customer', 'Mohan Patel', '9000000008', hashDemo, 'Khempur', 1);
  cust.sunita = addUser('customer', 'Sunita Devi', '9000000009', hashDemo, 'Nehru Nagar', 1);
  cust.deepak = addUser('customer', 'Deepak Verma', '9000000010', hashDemo, 'Junwani', 1);

  // Vendor users
  const vu = {};
  function vendorUser(key, name, phone) { vu[key] = addUser('vendor', name, phone, hashDemo, 'Chichola', 1); }

  vendorUser('rahul', 'Rahul Sahu', '9000000003');
  vendorUser('suresh', 'Suresh Dhruw', '9000000004');
  vendorUser('kisan_ramesh', 'Ramesh Patel', '9000000005');
  vendorUser('ramesh', 'Ramesh Netam', '9000000011');
  vendorUser('shyam', 'Shyam Verma', '9000000012');
  vendorUser('sunil', 'Sunil Kumar', '9000000013');
  vendorUser('ravi', 'Ravi Sahu', '9000000014');
  vendorUser('sharma', 'Vikas Sharma', '9000000015');
  vendorUser('kisan_suresh', 'Suresh Kumar', '9000000016');
  vendorUser('kisan_mahesh', 'Mahesh Sahu', '9000000017');

  const V = {};
  V.rahul = addVendor({ userId: vu.rahul, shop: 'Rahul Bike Repair', category: 'bike', owner: 'Rahul Sahu', phone: '9000000003', area: 'Chichola', dLat: 0.0080, dLng: 0.0065, verified: 1, rating: 4.8, ratingCount: 124, about: 'Chichola Highway Road par 12 saal ka bharosemand bike repair workshop. Doorstep seva bhi uplabdh.', image: '/assets/bike-shop.jpg', services: [['Puncture', 'पंचर', 50, 'job'], ['Full Service', 'फुल सर्विस', 250, 'job'], ['Engine Kaam', 'इंजन का काम', 300, 'job'], ['Chain Brake', 'चेन/ब्रेक', 100, 'job'], ['Battery Check', 'बैटरी चेक', 0, 'job']] });
  V.ramesh = addVendor({ userId: vu.ramesh, shop: 'Ramesh Bike Point', category: 'bike', owner: 'Ramesh Netam', phone: '9000000011', area: 'Chichola', dLat: 0.0060, dLng: -0.0030, verified: 1, rating: 4.8, ratingCount: 120, about: 'Station Road, Chichola. Quick puncture aur full service.', image: '/assets/bike-shop.jpg', services: STARTER_SERVICES.bike });
  V.shyam = addVendor({ userId: vu.shyam, shop: 'Shyam Auto Repair', category: 'bike', owner: 'Shyam Verma', phone: '9000000012', area: 'Chichola', dLat: 0.0140, dLng: 0.0130, verified: 1, rating: 4.6, ratingCount: 89, about: 'Highway Chowk par tez service. 30 minute me puncture.', image: '/assets/bike-shop.jpg', services: STARTER_SERVICES.bike });
  V.sunil = addVendor({ userId: vu.sunil, shop: 'Sunil Electrical Services', category: 'electrician', owner: 'Sunil Kumar', phone: '9000000013', area: 'Chichola', dLat: 0.0110, dLng: 0.0120, verified: 1, rating: 4.5, ratingCount: 67, about: 'Ghar ki wiring, pankha, switch board aur har electrical kaam.', services: STARTER_SERVICES.electrician });
  V.ravi = addVendor({ userId: vu.ravi, shop: 'Ravi Electric Works', category: 'electrician', owner: 'Ravi Sahu', phone: '9000000014', area: 'Nehru Nagar', dLat: 0.0040, dLng: 0.0100, verified: 0, rating: 4.6, ratingCount: 54, about: 'Evening service uplabdh.', services: STARTER_SERVICES.electrician });
  V.suresh = addVendor({ userId: vu.suresh, shop: 'Suresh Plumbing Services', category: 'plumber', owner: 'Suresh Dhruw', phone: '9000000004', area: 'Chichola', dLat: 0.0090, dLng: 0.0100, verified: 1, rating: 4.7, ratingCount: 92, about: 'Nal repair, tanki safai aur pipe leakage ka bharosemand kaam.', services: STARTER_SERVICES.plumber });
  V.sharma = addVendor({ userId: vu.sharma, shop: 'Sharma Appliance Care', category: 'washing', owner: 'Vikas Sharma', phone: '9000000015', area: 'Chichola', dLat: 0.0120, dLng: 0.0100, verified: 1, rating: 4.6, ratingCount: 76, about: 'Washing machine ki doorstep repair aur full service.', services: STARTER_SERVICES.washing });
  V.kisan_ramesh = addVendor({ userId: vu.kisan_ramesh, shop: 'Tractor Malik Ramesh Patel', category: 'krishi', owner: 'Ramesh Patel', phone: '9000000005', area: 'Khempur', dLat: 0.0030, dLng: 0.0040, verified: 1, rating: 4.8, ratingCount: 200, about: 'Seedhe kisan se judo — diesel sahit tractor seva, koi bicholiya nahi.', image: '/assets/tractor.jpg', services: [['Jutai (Tractor)', 'जुताई – प्रति एकड़, डीज़ल सहित', 800, 'acre'], ['Pump Repair', 'पंप रिपेयर', 350, 'job']] });
  V.kisan_suresh = addVendor({ userId: vu.kisan_suresh, shop: 'Harvester Malik Suresh', category: 'krishi', owner: 'Suresh Kumar', phone: '9000000016', area: 'Khempur', dLat: 0.0070, dLng: 0.0050, verified: 1, rating: 4.7, ratingCount: 140, about: 'Harvester seva, per acre seedha malik.', image: '/assets/tractor.jpg', services: [['Harvester Seva', 'फसल कटाई – प्रति एकड़', 1200, 'acre']] });
  V.kisan_mahesh = addVendor({ userId: vu.kisan_mahesh, shop: 'Thresher Malik Mahesh', category: 'krishi', owner: 'Mahesh Sahu', phone: '9000000017', area: 'Khempur', dLat: 0.0110, dLng: 0.0080, verified: 0, rating: 4.6, ratingCount: 96, about: 'Thresher seva, per acre.', image: '/assets/tractor.jpg', services: [['Thresher Seva', 'दाना निकालना – प्रति एकड़', 500, 'acre']] });

  // Settings
  [['commission_pct', '10'], ['platform_fee', '0'], ['city', 'Bhilai, Chhattisgarh'], ['brand_name', 'Apna Mistri']].forEach(([k, v]) =>
    insert('INSERT INTO settings(key,value) VALUES(?,?)', [k, v], true));

  // Seed bookings + items + payouts
  function seedBooking({ code, customer, vendor, items, status, paid, method, dateOff, time, problem, createdAt, eta, payoutStatus }) {
    const subtotal = items.reduce((s, i) => s + i[2] * (i[3] || 1), 0);
    const fee = 0, total = subtotal, commissionPct = 10;
    const paidAt = paid ? nowIso() : null;
    const bid = insert(`INSERT INTO bookings(code,customer_id,vendor_id,category,status,date,time,problem,subtotal,platform_fee,total,commission_pct,eta_minutes,quote_amount,quote_mins,payment_status,payment_method,paid_at,created_at,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [code, cust[customer], vendor, get('SELECT category FROM vendors WHERE id=?', [vendor]).category, status, dayStr(dateOff), time, problem || '', subtotal, fee, total, commissionPct, eta, total, eta, paid ? 'paid' : 'unpaid', paid ? (method || 'upi') : null, paidAt, createdAt, createdAt], true);
    items.forEach(i => insert('INSERT INTO booking_items(booking_id,service_id,name,price,qty,unit) VALUES(?,?,?,?,?,?)', [bid, null, i[0], i[2], i[3] || 1, i[4] || 'job'], true));
    if (paid) {
      const commission = Math.round(total * commissionPct / 100);
      insert('INSERT INTO payouts(vendor_id,booking_id,amount,commission,status,method,created_at,paid_at) VALUES(?,?,?,?,?,?,?,?)',
        [vendor, bid, total - commission, commission, payoutStatus || 'pending', method || 'upi', createdAt, payoutStatus === 'paid' ? paidAt : null], true);
    }
    return bid;
  }

  const b1 = seedBooking({ code: 'AM-10241', customer: 'rumlal', vendor: V.suresh, items: [['Nal Repair', 'नल रिपेयर', 80, 1, 'job'], ['Tanki Safai', 'टंकी सफाई', 300, 1, 'job']], status: 'completed', paid: true, method: 'upi', dateOff: 0, time: '10:30 AM', problem: 'Nal se paani leak ho raha hai', createdAt: hoursAgo(6), eta: 45, payoutStatus: 'pending' });
  seedBooking({ code: 'AM-10238', customer: 'anjali', vendor: V.sharma, items: [['Full Service', 'फुल सर्विस', 250, 1, 'job']], status: 'completed', paid: true, method: 'upi', dateOff: -1, time: '9:15 AM', problem: 'Washing machine se awaaj aa rahi hai', createdAt: hoursAgo(28), eta: 30, payoutStatus: 'paid' });
  const b3 = seedBooking({ code: 'AM-10235', customer: 'ramesh', vendor: V.rahul, items: [['Puncture', 'पंचर', 50, 1, 'job'], ['Full Service', 'फुल सर्विस', 250, 1, 'job']], status: 'on_the_way', paid: false, dateOff: 0, time: '11:00 AM', problem: 'Rear tyre puncture + full service', createdAt: hoursAgo(2), eta: 45 });
  const b4 = seedBooking({ code: 'AM-10231', customer: 'mohan', vendor: V.kisan_ramesh, items: [['Jutai (Tractor)', 'जुताई – प्रति एकड़, डीज़ल सहित', 800, 1, 'acre'], ['Pump Repair', 'पंप रिपेयर', 350, 1, 'job']], status: 'completed', paid: true, method: 'cash', dateOff: -1, time: '8:00 AM', problem: 'Khet ki jutai aur pump repair', createdAt: isoAt(3, 8, 0), eta: 90, payoutStatus: 'paid' });
  seedBooking({ code: 'AM-10228', customer: 'sunita', vendor: V.sunil, items: [['Pankha Repair', 'पंखा रिपेयर', 100, 1, 'job']], status: 'accepted', paid: false, dateOff: 0, time: '12:15 PM', problem: 'Ceiling fan slow chal raha hai', createdAt: hoursAgo(4), eta: 30 });
  const b6 = seedBooking({ code: 'AM-10220', customer: 'deepak', vendor: V.rahul, items: [['Puncture', 'पंचर', 50, 1, 'job']], status: 'completed', paid: true, method: 'cash', dateOff: -2, time: '7:30 AM', problem: 'Front tyre puncture', createdAt: isoAt(4, 9, 0), eta: 30, payoutStatus: 'paid' });
  // A couple of older completed bookings so the 7-day chart is populated
  seedBooking({ code: 'AM-10211', customer: 'anjali', vendor: V.rahul, items: [['Full Service', 'फुल सर्विस', 250, 1, 'job']], status: 'completed', paid: true, method: 'upi', dateOff: -3, time: '10:00 AM', problem: 'Bike full service', createdAt: isoAt(5, 11, 0), eta: 40, payoutStatus: 'paid' });
  seedBooking({ code: 'AM-10205', customer: 'mohan', vendor: V.suresh, items: [['Pipe Leakage', 'पाइप लीकेज', 150, 1, 'job']], status: 'completed', paid: true, method: 'upi', dateOff: -4, time: '5:00 PM', problem: 'Bathroom pipe leakage', createdAt: isoAt(6, 16, 0), eta: 30, payoutStatus: 'paid' });

  // Reviews
  function seedReview(bookingId, vendor, customer, rating, comment, daysAgo) {
    insert('INSERT INTO reviews(booking_id,vendor_id,customer_id,rating,comment,created_at) VALUES(?,?,?,?,?,?)', [bookingId, vendor, cust[customer], rating, comment, isoAt(daysAgo, 18, 0)], true);
  }
  seedReview(b6, V.rahul, 'deepak', 5, 'Puncture 10 minute me theek kar diya. Keemat bhi uchit hai.', 3);
  seedReview(b1, V.suresh, 'rumlal', 5, 'Bahut acchi service. Nal ka kaam saaf aur time par hua.', 0);
  seedReview(b4, V.kisan_ramesh, 'mohan', 5, 'Jutai time par aur seedhe malik se hui. Diesel bhi include tha.', 2);
  insert('INSERT INTO reviews(booking_id,vendor_id,customer_id,rating,comment,created_at) VALUES(?,?,?,?,?,?)', [null, V.rahul, cust.ramesh, 5, 'Staff bahut vinamra hai. Full service ke baad bike smooth chal rahi hai.', isoAt(7, 12, 0)], true);
  insert('INSERT INTO reviews(booking_id,vendor_id,customer_id,rating,comment,created_at) VALUES(?,?,?,?,?,?)', [null, V.rahul, cust.anjali, 4, 'Engine ka kaam time par hua. Dukaan bharosemand hai.', isoAt(10, 12, 0)], true);

  // Disputes
  insert('INSERT INTO disputes(code,booking_id,raised_by,subject,status,created_at) VALUES(?,?,?,?,?,?)',
    ['DSP-2041', null, cust.anjali, 'Washing machine service ke baad extra charge bataya gaya', 'open', hoursAgo(20)], true);
  insert('INSERT INTO disputes(code,booking_id,raised_by,subject,status,created_at) VALUES(?,?,?,?,?,?)',
    ['DSP-2042', b3, cust.ramesh, 'Mistri late pahuncha — refund request', 'open', hoursAgo(1)], true);
}

async function initDb() {
  if (readyPromise) return readyPromise;
  readyPromise = (async () => {
    const SQL = await initSqlJs();
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      db = new SQL.Database(fs.readFileSync(DB_FILE));
    } else {
      db = new SQL.Database();
    }
    db.exec(SCHEMA);
    seed();
    persist();
    return true;
  })();
  return readyPromise;
}

module.exports = { initDb, all, get, run, insert, persist, AREAS, CATEGORIES, KRISHI_RATES, STARTER_SERVICES, dayStr, hoursAgo, isoAt, nowIso, DB_FILE };
