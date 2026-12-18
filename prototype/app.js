/* ============ Apna Mistri — working demo ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const wait = ms => new Promise(r => setTimeout(r, ms));
const ic = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n).toLocaleString('en-IN');

const CATS = {
  Bike:    { title: 'Bike Repair', hi: 'बाइक रिपेयर', icon: 'bike', tone: 'orange', listLabel: 'bike mechanic', providers: ['rahul', 'ramesh', 'shyam'] },
  Bijli:   { title: 'Electrician', hi: 'इलेक्ट्रिशियन', icon: 'bolt', tone: 'green', listLabel: 'electrician', providers: ['sunil', 'ravi'] },
  Plumber: { title: 'Plumber', hi: 'प्लंबर', icon: 'drop', tone: 'blue', listLabel: 'plumber', providers: ['suresh'] },
  Washing: { title: 'Washing Machine', hi: 'वॉशिंग मशीन', icon: 'washer', tone: 'orange', listLabel: 'washing machine expert', providers: ['sharma'] },
  Krishi:  { title: 'Krishi Seva', hi: 'कृषि सेवा', icon: 'leaf', tone: 'green', listLabel: 'kisan saathi', providers: ['kisan_ramesh', 'kisan_suresh', 'kisan_mahesh'] }
};

const DEFAULT_REVIEWS = [
  { n: 'Rakesh Kumar', i: 'RK', c: 'plain', t: '2 दिन पहले', r: 'बहुत अच्छी सर्विस। समय पर काम पूरा किया। कीमत भी उचित है।' },
  { n: 'Anjali Sharma', i: 'AS', c: 'plain', t: '1 हफ्ता पहले', r: 'काम बिल्कुल साफ और भरोसेमंद था। स्टाफ बहुत विनम्र है।' },
  { n: 'Mohan Patel', i: 'MP', c: 'green', t: '2 हफ्ता पहले', r: 'समय पर और साफ सफाई से काम हुआ। भरोसेमंद दुकान।' }
];

const SHOPS = {
  rahul: {
    name: 'Rahul Bike Repair', cat: 'Bike', icon: 'bike', tone: 'orange', dist: 1.2, rating: 4.8, reviews: 124, jobs: '124+',
    area: 'Chichola Highway Road', open: true, image: 'assets/bike-shop.jpg', tag: 'Puncture • Full Service',
    services: [
      { id: 'puncture', name: 'Puncture', hi: 'पंचर', price: 50 },
      { id: 'fullservice', name: 'Full Service', hi: 'फुल सर्विस', price: 250 },
      { id: 'engine', name: 'Engine Kaam', hi: 'इंजन का काम', price: 300, suffix: 'se shuru' },
      { id: 'chain', name: 'Chain Brake', hi: 'चेन/ब्रेक', price: 100 },
      { id: 'battery', name: 'Battery Check', hi: 'बैटरी चेक', price: 0, free: true }
    ],
    reviewList: [
      { n: 'Rakesh Kumar', i: 'RK', c: 'plain', t: '2 दिन पहले', r: 'बहुत अच्छी सर्विस। पंचर 10 मिनट में ठीक कर दिया। कीमत भी उचित है।' },
      { n: 'Anjali Sharma', i: 'AS', c: 'orange', t: '1 हफ्ता पहले', r: 'फुल सर्विस करवाई, बाइक अब बिल्कुल स्मूथ चल रही है। स्टाफ बहुत विनम्र है।' },
      { n: 'Mohan Patel', i: 'MP', c: 'green', t: '2 हफ्ता पहले', r: 'इंजन का काम समय पर और साफ सफाई से हुआ। भरोसेमंद दुकान।' }
    ]
  },
  ramesh: {
    name: 'Ramesh Bike Point', cat: 'Bike', icon: 'wrench', tone: 'orange', dist: 0.8, rating: 4.8, reviews: 120, jobs: '120+',
    area: 'Station Road, Chichola', open: true, image: 'assets/bike-shop.jpg', tag: 'Doorstep seva • Aaj available',
    services: [
      { id: 'puncture', name: 'Puncture', hi: 'पंचर', price: 50 },
      { id: 'fullservice', name: 'Full Service', hi: 'फुल सर्विस', price: 250 },
      { id: 'oil', name: 'Oil Change', hi: 'ऑयल चेंज', price: 150 },
      { id: 'chain', name: 'Chain Brake', hi: 'चेन/ब्रेक', price: 100 },
      { id: 'battery', name: 'Battery Check', hi: 'बैटरी चेक', price: 0, free: true }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  shyam: {
    name: 'Shyam Auto Repair', cat: 'Bike', icon: 'wrench', tone: 'orange', dist: 2.4, rating: 4.6, reviews: 89, jobs: '89+',
    area: 'Highway Chowk, Chichola', open: true, image: null, tag: 'Quick service • 30 min me',
    services: [
      { id: 'puncture', name: 'Puncture', hi: 'पंचर', price: 60 },
      { id: 'fullservice', name: 'Full Service', hi: 'फुल सर्विस', price: 280 },
      { id: 'engine', name: 'Engine Kaam', hi: 'इंजन का काम', price: 320, suffix: 'se shuru' },
      { id: 'chain', name: 'Chain Brake', hi: 'चेन/ब्रेक', price: 120 }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  sunil: {
    name: 'Sunil Electrical Services', cat: 'Bijli', icon: 'bolt', tone: 'green', dist: 1.9, rating: 4.5, reviews: 67, jobs: '67+',
    area: 'Ward 4, Chichola', open: true, image: null, tag: 'Aaj available',
    services: [
      { id: 'fan', name: 'Pankha Repair', hi: 'पंखा रिपेयर', price: 100 },
      { id: 'switch', name: 'Switch Board', hi: 'स्विच बोर्ड', price: 80 },
      { id: 'wiring', name: 'Wiring', hi: 'वायरिंग', price: 200 },
      { id: 'check', name: 'Basic Check', hi: 'बेसिक चेक', price: 0, free: true }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  ravi: {
    name: 'Ravi Electric Works', cat: 'Bijli', icon: 'bolt', tone: 'green', dist: 2.6, rating: 4.6, reviews: 54, jobs: '54+',
    area: 'Nehru Nagar, Chichola', open: true, image: null, tag: 'Evening available',
    services: [
      { id: 'fan', name: 'Pankha Repair', hi: 'पंखा रिपेयर', price: 120 },
      { id: 'switch', name: 'Switch Board', hi: 'स्विच बोर्ड', price: 100 },
      { id: 'wiring', name: 'Wiring', hi: 'वायरिंग', price: 250 },
      { id: 'cooler', name: 'Cooler Repair', hi: 'कूलर रिपेयर', price: 180 }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  suresh: {
    name: 'Suresh Plumbing Services', cat: 'Plumber', icon: 'drop', tone: 'blue', dist: 1.6, rating: 4.7, reviews: 92, jobs: '92+',
    area: 'Shivaji Nagar, Chichola', open: true, image: null, tag: 'Emergency seva',
    services: [
      { id: 'nal', name: 'Nal Repair', hi: 'नल रिपेयर', price: 80 },
      { id: 'tanki', name: 'Tanki Safai', hi: 'टंकी सफाई', price: 300 },
      { id: 'pipe', name: 'Pipe Leakage', hi: 'पाइप लीकेज', price: 150 },
      { id: 'check', name: 'Leak Check', hi: 'लीक चेक', price: 0, free: true }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  sharma: {
    name: 'Sharma Appliance Care', cat: 'Washing', icon: 'washer', tone: 'orange', dist: 2.2, rating: 4.6, reviews: 76, jobs: '76+',
    area: 'Bus Stand Road, Chichola', open: true, image: null, tag: 'Doorstep repair',
    services: [
      { id: 'service', name: 'Full Service', hi: 'फुल सर्विस', price: 250 },
      { id: 'motor', name: 'Motor Repair', hi: 'मोटर रिपेयर', price: 400 },
      { id: 'check', name: 'Inspection', hi: 'जांच', price: 0, free: true }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  kisan_ramesh: {
    name: 'Tractor Malik Ramesh Patel', cat: 'Krishi', icon: 'tractor', tone: 'darkgreen', dist: 0.5, rating: 4.8, reviews: 200, jobs: '200+',
    area: 'Khempur, Bhilai', open: true, image: 'assets/tractor.jpg', tag: 'Direct malik • Diesel sahit',
    services: [
      { id: 'jutai', name: 'Jutai (Tractor)', hi: 'जुताई – प्रति एकड़, डीज़ल सहित', price: 800, suffix: 'per acre' },
      { id: 'pump', name: 'Pump Repair', hi: 'पंप रिपेयर', price: 350 }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  kisan_suresh: {
    name: 'Harvester Malik Suresh', cat: 'Krishi', icon: 'tractor', tone: 'darkgreen', dist: 1.2, rating: 4.7, reviews: 140, jobs: '140+',
    area: 'Khempur, Bhilai', open: true, image: 'assets/tractor.jpg', tag: 'Per acre • Direct malik',
    services: [
      { id: 'harvest', name: 'Harvester Seva', hi: 'फसल कटाई – प्रति एकड़', price: 1200, suffix: 'per acre' }
    ],
    reviewList: DEFAULT_REVIEWS
  },
  kisan_mahesh: {
    name: 'Thresher Malik Mahesh', cat: 'Krishi', icon: 'tractor', tone: 'darkgreen', dist: 2.0, rating: 4.6, reviews: 96, jobs: '96+',
    area: 'Khempur, Bhilai', open: true, image: 'assets/tractor.jpg', tag: 'Per acre • Direct malik',
    services: [
      { id: 'thresher', name: 'Thresher Seva', hi: 'दाना निकालना – प्रति एकड़', price: 500, suffix: 'per acre' }
    ],
    reviewList: DEFAULT_REVIEWS
  }
};

const DATES = [
  { v: '18', dow: 'शुक्र', label: 'आज' },
  { v: '19', dow: 'शनि', label: 'कल' },
  { v: '20', dow: 'रवि', label: 'परसों' }
];
const TIMES = ['9:00 AM', '11:00 AM', '2:00 PM', '4:00 PM', '6:00 PM', '7:30 PM'];

const ADMIN_RATE_ITEMS = [
  { key: 'jutai', name: 'Jutai', hi: 'जुताई', rate: 800 },
  { key: 'harvest', name: 'Harvester', hi: 'फसल कटाई', rate: 1200 },
  { key: 'thresher', name: 'Thresher', hi: 'दाना निकालना', rate: 600 },
  { key: 'minjai', name: 'Minjai', hi: 'मिंजाई', rate: 500 },
  { key: 'anya', name: 'Anya', hi: 'अन्य काम', rate: 400 }
];

const state = {
  role: 'customer', view: 'home', cat: 'Bike', range: 3, shopId: null, picked: {}, problem: '',
  date: '18', time: '9:00 AM', booking: null, fav: false, partnerTab: 'home', demoRunning: false,
  adminTab: 'overview', adminFilter: 'all', adminUsersTab: 'customers',
  calcService: 'jutai', calcMins: 90, joinCat: 'Bike', joinName: '', joinOwner: '', joinMobile: '', joinLocation: 'Chichola',
  admin: {
    commission: 10,
    payoutProcessed: false,
    disputes: { 'DSP-2041': false, 'DSP-2042': false },
    customers: [
      { id: 'c1', name: 'Rumlal Shori', phone: '98765 43210', area: 'Shivaji Nagar', joined: 'Sep 2026', verified: true },
      { id: 'c2', name: 'Anjali Sharma', phone: '98271 55109', area: 'Nehru Nagar', joined: 'Oct 2026', verified: true },
      { id: 'c3', name: 'Ramesh Kumar', phone: '97555 44021', area: 'Chichola', joined: 'Nov 2026', verified: true },
      { id: 'c4', name: 'Mohan Patel', phone: '93011 28876', area: 'Khempur', joined: 'Nov 2026', verified: false },
      { id: 'c5', name: 'Sunita Devi', phone: '90981 77430', area: 'Ward 4', joined: 'Dec 2026', verified: true },
      { id: 'c6', name: 'Deepak Verma', phone: '99933 10287', area: 'Junwani', joined: 'Dec 2026', verified: true }
    ],
    partners: [
      { id: 'rahul', name: 'Rahul Bike Repair', owner: 'Rahul Sahu', cat: 'Bike', area: 'Chichola Highway Road', phone: '98765 43210', rating: 4.8, verified: true, jobs: 124 },
      { id: 'ramesh', name: 'Ramesh Bike Point', owner: 'Ramesh Netam', cat: 'Bike', area: 'Station Road', phone: '98271 90034', rating: 4.8, verified: true, jobs: 120 },
      { id: 'shyam', name: 'Shyam Auto Repair', owner: 'Shyam Verma', cat: 'Bike', area: 'Highway Chowk', phone: '97555 66120', rating: 4.6, verified: true, jobs: 89 },
      { id: 'sunil', name: 'Sunil Electrical Services', owner: 'Sunil Kumar', cat: 'Bijli', area: 'Ward 4', phone: '93011 20276', rating: 4.5, verified: true, jobs: 67 },
      { id: 'ravi', name: 'Ravi Electric Works', owner: 'Ravi Sahu', cat: 'Bijli', area: 'Nehru Nagar', phone: '90981 11265', rating: 4.6, verified: false, jobs: 54 },
      { id: 'suresh', name: 'Suresh Plumbing Services', owner: 'Suresh Dhruw', cat: 'Plumber', area: 'Shivaji Nagar', phone: '99933 78410', rating: 4.7, verified: true, jobs: 92 },
      { id: 'sharma', name: 'Sharma Appliance Care', owner: 'Vikas Sharma', cat: 'Washing', area: 'Bus Stand Road', phone: '98271 33018', rating: 4.6, verified: true, jobs: 76 },
      { id: 'kisan_ramesh', name: 'Tractor Malik Ramesh Patel', owner: 'Ramesh Patel', cat: 'Krishi', area: 'Khempur', phone: '94077 88210', rating: 4.8, verified: true, jobs: 200 },
      { id: 'kisan_mahesh', name: 'Thresher Malik Mahesh', owner: 'Mahesh Sahu', cat: 'Krishi', area: 'Khempur', phone: '88155 70934', rating: 4.6, verified: false, jobs: 96 }
    ],
    seeded: [
      { id: 'AM-10241', shopId: 'suresh', customer: 'Rumlal Shori', items: [{ name: 'Nal Repair', price: 80 }, { name: 'Tanki Safai', price: 300 }], total: 380, date: '18', time: '10:30 AM', status: 'completed', eta: 45 },
      { id: 'AM-10238', shopId: 'sharma', customer: 'Anjali Sharma', items: [{ name: 'Full Service', price: 250 }], total: 250, date: '18', time: '9:15 AM', status: 'completed', eta: 30 },
      { id: 'AM-10235', shopId: 'rahul', customer: 'Ramesh Kumar', items: [{ name: 'Puncture', price: 50 }, { name: 'Full Service', price: 250 }], total: 300, date: '18', time: '11:00 AM', status: 'onway', eta: 45 },
      { id: 'AM-10231', shopId: 'kisan_ramesh', customer: 'Mohan Patel', items: [{ name: 'Jutai (Tractor) 90 min', price: 1200 }], total: 1200, date: '18', time: '8:00 AM', status: 'completed', eta: 90 },
      { id: 'AM-10228', shopId: 'sunil', customer: 'Sunita Devi', items: [{ name: 'Pankha Repair', price: 100 }], total: 100, date: '18', time: '12:15 PM', status: 'accepted', eta: 30 }
    ]
  },
  partnerRates: { jutai: 800, harvest: 1200, thresher: 600, minjai: 500, anya: 400 }
};

let appEl, toastTimer = null;

/* ---------- small helpers ---------- */
function getShop() { return state.shopId ? SHOPS[state.shopId] : null; }
function pickedItems() { const s = getShop(); return s ? s.services.filter(x => state.picked[x.id]) : []; }
function cartTotal() { return pickedItems().reduce((a, b) => a + b.price, 0); }
function baseEta(n) { return n <= 1 ? 30 : n === 2 ? 45 : 60; }
function dateText() { return state.date + ' दिसंबर 2026'; }
function dateShort() { return state.date + ' दिसंबर'; }
function statusBar() {
  return `<div class="island"></div><div class="statusbar"><span>9:41</span><div class="status-right"><span class="sig"><i></i><i></i><i></i><i></i></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9c6-5.5 14-5.5 20 0M5.5 12.5c4-3.6 9-3.6 13 0M9 16c2-1.8 4-1.8 6 0"/><circle cx="12" cy="19" r=".9" fill="currentColor" stroke="none"/></svg><span class="batt"><i></i></span></div></div>`;
}
function navCustomer(active) {
  const item = (id, icon, label) => `<button class="nav-item ${active === id ? 'active' : ''}" data-nav="${id}" type="button">${ic(icon)}<span>${label}</span></button>`;
  return `<div class="bottom-nav">${item('home', 'home', 'Home')}${item('bookings', 'calendar', 'Bookings')}${item('help', 'help', 'Help')}</div>`;
}
function priceHtml(s) {
  if (s.free) return `<span class="free">Free</span>`;
  return `${money(s.price)}${s.suffix ? `<small> ${s.suffix}</small>` : ''}`;
}
function serviceIcon(shop, idx) {
  if (shop.cat === 'Bike') return ['wrench', 'bike', 'bolt', 'wrench', 'shield'][idx % 5];
  if (shop.cat === 'Krishi') return ['tractor', 'leaf', 'tractor', 'wrench'][idx % 4];
  return [CATS[shop.cat].icon, 'wrench', 'check', 'shield'][idx % 4];
}

/* ---------- Home ---------- */
function viewHome() {
  const svc = (cat, cls) => {
    const c = CATS[cat];
    return `<button class="svc-card ${cls}" data-open-cat="${cat}" type="button">
      <span class="svc-ico">${ic(c.icon)}</span>
      <strong>${c.title}</strong><small>${c.hi}</small>
      <span class="svc-cta">${ic('phone')} CALL</span>
    </button>`;
  };
  return `<div class="view-scroll enter">
    <div class="home-hero">
      <div class="home-top">
        <div class="loc"><span class="loc-icon">${ic('pin')}</span><div><strong>Chichola</strong><small>Bhilai • Chhattisgarh</small></div></div>
        <div class="seva-badge"><b>3 KM</b>Tak Seva</div>
      </div>
      <div class="logo-word">APNA <span>MISTRI</span></div>
      <button class="searchbar" data-action="search-demo" type="button">${ic('search')} Kya kaam karwana hai?</button>
      <div class="promo-banner">
        <span class="promo-ico">${ic('truck')}</span>
        <div><strong>Chichola Highway se 10 KM tak seva</strong><small>Tez, bharosemand aur local mistri ab aapke paas</small></div>
      </div>
      <div class="sec-head"><h2>हमारी सेवाएं</h2><span>सभी देखें ›</span></div>
      <div class="services-grid">
        ${svc('Bike', 'bike')}${svc('Bijli', 'bijli')}${svc('Plumber', 'plumber')}${svc('Washing', 'washer')}
      </div>
      <button class="krishi-row" data-open-cat="Krishi" type="button">
        <span class="svc-ico">${ic('leaf')}</span>
        <span class="txt"><strong>Krishi Seva</strong><small>कृषि सेवा • Tractor, harvester</small></span>
        <span class="svc-cta">${ic('phone')} CALL</span>
      </button>
    </div>
  </div>${navCustomer('home')}`;
}

/* ---------- Listing ---------- */
function viewList() {
  const cat = CATS[state.cat];
  const list = cat.providers.map(id => ({ id, ...SHOPS[id] })).filter(s => s.dist <= state.range);
  const cards = list.length ? list.map(s => `
    <div class="shop-card" data-open-shop="${s.id}" role="button" tabindex="0">
      <div class="shop-ico tone-${s.tone}">${ic(s.icon)}</div>
      <div class="shop-info">
        <div class="shop-top"><strong>${s.name}</strong>${s.open ? '<span class="open-pill">Open</span>' : ''}</div>
        <div class="shop-meta">${s.dist} KM door</div>
        <div class="shop-rating">${ic('star', 'fill')}<b>${s.rating}</b> · ${s.jobs} jobs poore</div>
        <span class="tag">#${s.tag}</span>
      </div>
      <button class="call-btn" data-action="call" data-name="${esc(s.name)}" type="button">${ic('phone')} CALL</button>
    </div>`).join('') : `
    <div class="empty-block">
      <div class="big-ic">${ic('pin')}</div>
      <h3>Is range me koi ${cat.listLabel} nahi</h3>
      <p>Range badhakar dobara dekhein. Chichola me aas-paas aur bhi mistri hain.</p>
    </div>`;
  return `<div class="subhead"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div><h2>${cat.title} - ${cat.hi}</h2><small>Verified local mistri aapke paas</small></div></div>
  <div class="view-scroll enter">
    <div class="list-wrap">
      <div class="loc-chip">${ic('pin')} Chichola</div>
      <div class="range-pills">
        ${[1, 2, 3].map(r => `<button class="range-pill ${state.range === r ? 'active' : ''}" data-range="${r}" type="button">${r} KM</button>`).join('')}
      </div>
      ${state.cat === 'Krishi' ? `<div class="krishi-banner"><span class="kb-ic">${ic('leaf')}</span><div><strong>Krishi — Kisan Sidha Malik Se Judega</strong><small>Seedhe kisan se malik ko jodein • bina kisi bicholiye ke</small><span class="kb-pill">${ic('shield')} Direct Connection • No Middleman</span></div></div>` : ''}
      <div class="list-title"><h2><b>${state.range} KM</b> ke bhitar ${cat.listLabel}</h2><span>${list.length} available ›</span></div>
      ${cards}
      <div class="info-strip">${ic('shield')} Aapko sirf ${state.range} KM tak ke verified mistri dikh rahe hain. Number hidden rehta hai.</div>
    </div>
  </div>${navCustomer('home')}`;
}

/* ---------- Detail ---------- */
function viewDetail() {
  const shop = getShop();
  if (!shop) return viewList();
  const reviews = shop.reviewList || DEFAULT_REVIEWS;
  const hero = shop.image
    ? `<img src="${shop.image}" alt="${esc(shop.name)}" onerror="this.style.display='none'">`
    : `<div style="width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(140deg,#e7f1e2,#f8ecdd);color:${shop.tone === 'green' ? '#2f8f46' : '#e9781b'};font-size:64px">${ic(shop.icon)}</div>`;
  const rates = shop.services.map((s, i) => `
    <div class="rate-row">
      <span class="rate-ico">${ic(serviceIcon(shop, i))}</span>
      <span class="rate-name">${s.name}<small>${s.hi}</small></span>
      <span class="rate-price ${s.free ? 'free' : ''}">${priceHtml(s)}</span>
    </div>`).join('');
  const revHtml = reviews.map(r => `
    <div class="review-card">
      <span class="avatar ${r.c}">${r.i}</span>
      <div class="review-main">
        <div class="review-top"><b>${r.n}</b><small>${r.t}</small></div>
        <div class="review-stars">★★★★★</div>
        <p class="review-text">${r.r}</p>
      </div>
    </div>`).join('');
  const flag = shop.cat === 'Krishi' ? 'Direct malik • No middleman' : shop.cat === 'Bike' ? 'Doorstep bike service' : 'Verified local partner';
  return `<div class="view-scroll enter">
    <div class="hero">
      ${hero}
      <button class="round-btn" data-action="back" type="button" aria-label="Back">${ic('arrow-left')}</button>
      <button class="round-btn right fav ${state.fav ? 'saved' : ''}" data-action="fav" type="button" aria-label="Save">${ic('heart', state.fav ? 'fill' : '')}</button>
      <span class="hero-flag">${flag}</span>
    </div>
    <div class="detail-body">
      <div class="detail-title">
        <h1>${shop.name}</h1>
        <span class="open-pill">Open Now</span>
      </div>
      <div class="detail-meta">
        <span class="star">★</span><b>${shop.rating}</b><span>(${shop.reviews} reviews)</span><span class="sep"></span>
        <span>${ic('pin')} ${shop.dist} KM · ${shop.area}</span>
      </div>
      <div class="sec-head"><h2>सर्विस और कीमतें</h2><span>${shop.services.length} services</span></div>
      <div class="rate-list">${rates}</div>
      <div class="cta-pair">
        <button class="cta-call" data-action="call" data-name="${esc(shop.name)}" type="button">${ic('phone')} कॉल करें - CALL</button>
        <button class="cta-wa" data-action="whatsapp" type="button">${ic('whatsapp')} व्हाट्सएप</button>
      </div>
      <div class="review-head"><h2>ग्राहक समीक्षा</h2><span>${shop.rating} · ${shop.reviews} समीक्षाएँ</span></div>
      ${revHtml}
    </div>
  </div>
  <div class="sticky-foot"><button class="btn-green w100" data-action="open-select" type="button">${ic('wrench')} Kaam Chunein / Mistri Ko Bulao</button></div>`;
}
/* ---------- Select services ---------- */
function viewSelect() {
  const shop = getShop();
  if (!shop) return viewHome();
  const picked = pickedItems();
  const total = cartTotal();
  const rows = shop.services.map(s => `
    <button class="select-row ${state.picked[s.id] ? 'selected' : ''}" data-toggle-service="${s.id}" type="button" aria-pressed="${!!state.picked[s.id]}">
      <span class="checkbox">${ic('check')}</span>
      <span class="sel-name">${s.name}<small>${s.hi}</small></span>
      <span class="sel-price ${s.free ? 'free' : ''}">${priceHtml(s)}</span>
    </button>`).join('');
  const names = picked.length ? picked.map(s => s.name).join(' + ') : 'Koi kaam chuna nahi';
  return `<div class="subhead grad">
      <button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button>
      <div class="brand-inline">${ic('wrench')} Apna Mistri</div>
      <span class="sub-right">${ic('bell')}</span>
    </div>
    <div class="view-scroll enter">
      <div class="select-wrap">
        <h1>Kaam Chunein - ${shop.name}</h1>
        <p class="sub">Kaam select karein aur Mistri ko turant bulayein</p>
        <div class="select-list">${rows}</div>
        <div class="total-box">
          <div class="total-top"><span>Total</span><strong>${money(total)}</strong></div>
          <div class="total-sub">(${names})</div>
          <div class="problem-field">${ic('edit')}<input id="problemInput" type="text" maxlength="80" placeholder="Apni problem likhein" value="${esc(state.problem)}" autocomplete="off"></div>
        </div>
      </div>
    </div>
    <div class="sticky-foot"><button class="btn-green w100" data-action="to-schedule" type="button">${ic('phone')} Mistri Ko Bulao / Call Karo</button></div>`;
}

/* ---------- Schedule ---------- */
function viewSchedule() {
  const dateCards = DATES.map(d => `
    <button class="date-card ${state.date === d.v ? 'active' : ''}" data-pick-date="${d.v}" type="button">
      <span class="dow">${d.dow}</span><b>${d.v}</b><small>${d.label}</small>
    </button>`).join('');
  const times = TIMES.map(t => `<button class="time-chip ${state.time === t ? 'active' : ''}" data-pick-time="${t}" type="button">${t}</button>`).join('');
  return `<div class="subhead grad">
      <button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button>
      <div class="brand-inline">${ic('wrench')} Apna Mistri</div>
      <span class="sub-right">${ic('calendar')}</span>
    </div>
    <div class="view-scroll enter">
      <div class="schedule-wrap">
        <h1>Kaam Kab Karana Hai?</h1>
        <p class="sub">Apni suvidha ke anusar tarikh aur samay chunein</p>
        <div class="month-row">${ic('chev')} दिसंबर 2026 ${ic('chev')}</div>
        <div class="date-row">${dateCards}</div>
        <div class="sec-head"><h2>समय चुनें</h2><span>${TIMES.length} slots</span></div>
        <div class="time-grid">${times}</div>
        <div class="pick-summary">${ic('clock')}<span>Aapne chuna: <b>${dateText()} • ${state.time}</b><br>Mistri isi samay par pahunchega.</span></div>
      </div>
    </div>
    <div class="sticky-foot"><button class="btn-green w100" data-action="to-summary" type="button">Aage Badein ${ic('arrow-right')}</button></div>`;
}

/* ---------- Summary ---------- */
function viewSummary() {
  const shop = getShop();
  if (!shop) return viewHome();
  const items = pickedItems();
  const total = cartTotal();
  if (!items.length) return viewSelect();
  const itemRows = items.map(s => `<div class="sum-item"><span>${s.name}${s.free ? ' <small>Free</small>' : ''}</span><b>${s.free ? '₹0' : money(s.price)}</b></div>`).join('');
  return `<div class="subhead grad">
      <button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button>
      <div class="brand-inline">बुकिंग विवरण</div>
      <span class="sub-right">${ic('shield')}</span>
    </div>
    <div class="view-scroll enter">
      <div class="summary-wrap">
        <div class="sum-card">
          <div class="sum-shop">
            <span class="shop-ico tone-${shop.tone}">${ic(shop.icon)}</span>
            <div><strong>${shop.name}</strong><small>${ic('star', 'fill')} ${shop.rating} · ${shop.dist} km door · ${shop.area}</small></div>
          </div>
          <div class="green-block">
            <h3>सेवा विवरण</h3>
            ${itemRows}
            <div class="sum-eta">${ic('clock')} Anumaanit samay: <b>${baseEta(items.length)} minute</b> <span>Price & Time Quote</span></div>
            <div class="datetime-row">
              <span>${ic('calendar')} ${dateText()}</span>
              <span>${ic('clock')} ${state.time}</span>
            </div>
          </div>
          <div class="bill-block">
            <h3>बिल विवरण</h3>
            <div class="bill-row"><span>Service charge</span><b>${money(total)}</b></div>
            <div class="bill-row"><span>Platform fee <em>LAUNCH OFFER</em></span><b>₹0</b></div>
            <div class="bill-total"><span>Total payable</span><strong>${money(total)}</strong></div>
          </div>
        </div>
        ${state.problem.trim() ? `<div class="info-strip">${ic('edit')} Aapki problem: “${esc(state.problem.trim())}”</div>` : ''}
        <div class="secure-line">${ic('shield')} 100% surakshit booking • Payment kaam ke baad</div>
      </div>
    </div>
    <div class="sticky-foot">
      <p class="foot-note">${ic('lock')} Aapka number mistri ko nahi dikhega</p>
      <button class="btn-orange w100" data-action="book-now" type="button">Book Karo</button>
    </div>`;
}

/* ---------- Booking state ---------- */
function createBooking() {
  const items = pickedItems();
  if (!items.length) return;
  state.booking = {
    id: 'AM-' + Math.floor(10000 + Math.random() * 89999),
    shopId: state.shopId,
    customer: 'Rumlal Shori',
    initials: 'RS',
    items: items.map(s => ({ id: s.id, name: s.name, price: s.price })),
    total: cartTotal(),
    eta: baseEta(items.length),
    quoteAmount: cartTotal(),
    quoteMins: baseEta(items.length),
    msg: '',
    date: state.date,
    time: state.time,
    status: 'new',
    problem: state.problem.trim()
  };
  state.view = 'confirmed';
  render();
}
function estimateMins(booking) {
  if (booking && booking.eta) return booking.eta;
  const n = booking ? booking.items.length : 2;
  return baseEta(n);
}
const STATUS_META = {
  new:        { label: 'Confirmed', cls: 'new', tl: ['done', 'current', '', ''], note: 'Mistri ko booking bhej di gayi hai' },
  quoted:     { label: 'Naya Quote', cls: 'new', tl: ['done', '', '', ''], note: 'Dukaan Wala ne naya quote bheja hai' },
  accepted:   { label: 'Mistri Accepted', cls: 'accepted', tl: ['done', 'current', '', ''], note: 'Mistri ne booking accept kar li hai' },
  onway:      { label: 'On the Way', cls: 'inprogress', tl: ['done', 'done', 'current', ''], note: 'Mistri aapke raaste me hai' },
  completed:  { label: 'Completed', cls: 'completed', tl: ['done', 'done', 'done', 'done'], note: 'Kaam poora • Payment ho gaya' },
  rejected:   { label: 'Cancelled', cls: 'new', tl: ['done', '', '', ''], note: 'Dukaan Wala ne booking reject kar di hai' }
};

/* ---------- Confirmed ---------- */
function viewConfirmed() {
  const b = state.booking;
  if (!b) return viewHome();
  const shop = SHOPS[b.shopId];
  return `<div class="view-scroll enter">
    <div class="confirm-wrap">
      <div class="success-ring">${ic('check')}</div>
      <h1>Booking Confirm!</h1>
      <p class="confirm-sub">${shop.name} ko aapki booking mil gayi hai. Wo aapko secure call karenge.</p>
      <div class="booking-id">Booking ID <b>#${b.id}</b></div>
      <div class="confirm-card">
        <div class="confirm-row"><span class="cr-left">${ic('store')} Mistri</span><b>${shop.name}</b></div>
        <div class="confirm-row"><span class="cr-left">${ic('wrench')} Kaam</span><b>${b.items.map(i => i.name).join(' + ')}</b></div>
        <div class="confirm-row"><span class="cr-left">${ic('calendar')} Samay</span><b>${b.date} दिसंबर • ${b.time}</b></div>
        <div class="confirm-row total"><span>Total</span><b>${money(b.total)}</b></div>
      </div>
      <div class="secure-line">${ic('lock')} Aapka number hidden rahega • Secure call</div>
      <button class="btn-green w100" data-action="track-booking" type="button" style="margin-top:10px">Track Booking ${ic('arrow-right')}</button>
      <button class="link-btn" data-action="go-home" type="button">Home par wapas jayein</button>
    </div>
  </div>`;
}

/* ---------- Customer bookings ---------- */
function viewBookings() {
  const b = state.booking;
  let body;
  if (b) {
    const shop = SHOPS[b.shopId];
    const meta = STATUS_META[b.status];
    const labels = ['Booking', 'Accept', 'On the Way', 'Complete'];
    const tl = meta.tl.map((c, i) => `<div class="tl-step ${c}">${labels[i]}</div>`).join('');
    body = `<div class="booking-card">
      <div class="bc-top"><small>#${b.id}</small><span class="status-pill ${meta.cls}">${meta.label}</span></div>
      <div class="bc-shop">
        <span class="shop-ico tone-${shop.tone}">${ic(shop.icon)}</span>
        <div><strong>${shop.name}</strong><small>${meta.note}</small></div>
      </div>
      <div class="bc-items">
        ${b.items.map(i => `<div class="bc-item"><span>${i.name}</span><b>${money(i.price)}</b></div>`).join('')}
        <div class="bc-item" style="border-top:1px dashed #e1e7de;margin-top:4px;padding-top:5px"><span>${ic('calendar')} ${b.date} दिसंबर • ${b.time}</span><b>${money(b.total)}</b></div>
      </div>
      <div class="timeline">${tl}</div>
      ${b.status === 'quoted' && b.quote ? `<div class="quote-box">
        <div class="qb-head">${ic('send')} Dukaan Wala ka naya quote</div>
        <div class="qb-amt"><b>${money(b.quote.amount)}</b><span>${b.quote.mins} minute</span></div>
        ${b.quote.msg ? `<p>“${esc(b.quote.msg)}”</p>` : ''}
      </div>` : ''}
      ${b.status === 'quoted' ? `<div class="booking-actions quote-actions">
        <button class="btn-green" data-action="approve-quote" type="button">${ic('check')} Quote Approve</button>
        <button class="btn-outline" data-action="decline-quote" type="button">Decline</button>
      </div>` : b.status === 'rejected' ? `<div class="booking-actions"><button class="btn-outline w100" data-nav="home" type="button">Dobara Book Karein</button></div>` : `<div class="booking-actions">
        <button class="btn-green" data-action="call" data-name="${esc(shop.name)}" type="button">${ic('phone')} Mistri Ko Call</button>
        <button class="btn-outline" data-action="booking-help" type="button">${b.status === 'completed' ? 'Bill Dekhein' : 'Help'}</button>
      </div>`}
    </div>
    <div class="info-strip">${ic('shield')} ${b.status === 'completed' ? 'Payment mil gaya. Apna anubhav share karna na bhoolein.' : b.status === 'quoted' ? 'Quote approve karne par mistri aapke liye nikalega. Price tabhi badlegi.' : b.status === 'rejected' ? 'Aap kisi dusre mistri ko bhi book kar sakte hain.' : 'Call Apna Mistri ke through jaati hai. Aapka number hidden rehta hai.'}</div>`;
  } else {
    body = `<div class="empty-block">
      <div class="big-ic">${ic('calendar')}</div>
      <h3>Abhi koi booking nahi</h3>
      <p>Bike repair, bijli, plumber ya krishi seva — koi bhi kaam book karein, status yahan dikhega.</p>
      <button class="btn-green" data-nav="home" type="button" style="margin-top:12px;height:40px;padding:0 18px">Seva Book Karein</button>
    </div>`;
  }
  return `<div class="plain-head"><div><div class="eyebrow">APNA MISTRI</div><h2>Meri Bookings</h2></div><span class="avatar orange">RS</span></div>
  <div class="view-scroll enter"><div class="bookings-wrap">${body}</div></div>${navCustomer('bookings')}`;
}

/* ---------- Help ---------- */
function viewHelp() {
  return `<div class="plain-head"><div><div class="eyebrow">APNA MISTRI</div><h2>Madad Chahiye?</h2></div><span class="avatar green">${ic('headphones')}</span></div>
  <div class="view-scroll enter">
    <div class="help-wrap">
      <button class="help-card" data-action="support" type="button"><span class="h-ic">${ic('phone')}</span><div><strong>Support ko call karein</strong><small>Roz 8 AM – 9 PM • Hindi & Chhattisgarhi</small></div><span class="chev">${ic('chev')}</span></button>
      <button class="help-card" data-action="whatsapp" type="button"><span class="h-ic">${ic('whatsapp')}</span><div><strong>WhatsApp par message karein</strong><small>Booking, payment ya complaint ke liye</small></div><span class="chev">${ic('chev')}</span></button>
      <button class="help-card" data-action="safety" type="button"><span class="h-ic">${ic('shield')}</span><div><strong>Safety & Privacy</strong><small>Number hidden, verified mistri, secure payment</small></div><span class="chev">${ic('chev')}</span></button>
      <div class="faq-box">
        <h3>Aam sawal</h3>
        <div class="faq-item"><b>Mistri ka number kaise milega?</b><span>Number hidden rehta hai. Call button dabane par call Apna Mistri ke through connect hoti hai.</span></div>
        <div class="faq-item"><b>Payment kab karna hai?</b><span>Kaam poora hone ke baad. Abhi platform fee ₹0 hai.</span></div>
        <div class="faq-item"><b>Booking cancel kaise karein?</b><span>Mistri accept karne se pehle support ko call ya WhatsApp karein.</span></div>
      </div>
    </div>
  </div>${navCustomer('help')}`;
}
/* ---------- Partner / Dukaan Wala ---------- */
function partnerNav(active) {
  const item = (id, icon, label) => `<button class="nav-item ${active === id ? 'active' : ''}" data-pnav="${id}" type="button">${ic(icon)}<span>${label}</span></button>`;
  return `<div class="bottom-nav partner-nav">${item('home', 'home', 'Home')}${item('bookings', 'calendar', 'Bookings')}${item('rates', 'sliders', 'Rates')}${item('earnings', 'wallet', 'Earnings')}${item('support', 'headphones', 'Support')}</div>`;
}
function partnerHeader(shop) {
  const init = shop ? shop.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase() : 'RB';
  return `<div class="partner-head">
    <button class="ph-btn" data-action="partner-menu" type="button" aria-label="Menu">${ic('menu')}</button>
    <h2>Dukaan Wala Dashboard</h2>
    <div class="ph-right"><button class="ph-btn ph-bell" data-action="partner-bell" type="button" aria-label="Notifications">${ic('bell')}</button><span class="avatar orange">${init}</span></div>
  </div>`;
}
function pBrandline() {
  return `<div class="p-brandline"><span>Apna Mistri</span><span class="verified">${ic('check')} Verified Partner</span></div>`;
}
function partnerHomeBody(b, shop) {
  if (!b) {
    return `${pBrandline()}
      <div class="p-title-row"><h2>New Booking</h2><span class="time-pill">Abhi koi booking nahi</span></div>
      <div class="p-empty">
        <div class="big-ic">${ic('bell')}</div>
        <h3>Nayi booking ka intezaar</h3>
        <p>Customer app se booking karein. Wo turant yahan dikhegi. Ya demo ke liye niche button dabayein.</p>
        <button class="btn-orange" data-action="simulate-booking" type="button">${ic('spark')} Demo booking bhejein</button>
        <button class="link-btn" data-action="open-join" type="button">Naya dukaan register karein →</button>
      </div>
      <div class="secure-strip">${ic('shield')} Verified partner hone ke naate aapko 3 KM ke andar ke customer milte hain.</div>`;
  }
  if (b.status === 'new') {
    return `${pBrandline()}
      <div class="p-title-row"><h2>New Booking</h2><span class="time-pill">Just now • 2 mins ago</span></div>
      <div class="p-card">
        <div class="p-badges"><span class="badge-new">${ic('spark')} NEW BOOKING</span><span class="badge-secure">${ic('shield')} Number Hidden • Secure Call</span></div>
        <div class="p-cust"><span class="avatar orange">${b.initials}</span><div><small>Customer</small><strong>${b.customer}</strong></div></div>
        <div class="p-loc">${ic('pin')} Shivaji Nagar, Chichola • ${shop.dist} km away</div>
        <div class="p-stats quote">
          <label class="p-stat p-stat-edit"><span class="p-stat-ic money">₹</span><span>Kitna Lagega</span><span class="p-quote-field"><span>Rs</span><input id="quoteAmount" type="number" min="0" max="99999" value="${b.quoteAmount ?? b.total}" inputmode="numeric" aria-label="Kitna lagega"></span></label>
          <label class="p-stat p-stat-edit"><span class="p-stat-ic time">${ic('clock')}</span><span>Kitna Time</span><span class="p-quote-field"><input id="quoteMins" type="number" min="10" max="480" step="5" value="${b.quoteMins ?? estimateMins(b)}" inputmode="numeric" aria-label="Kitna time"><span>Min</span></span></label>
        </div>
        <button class="p-call" data-action="partner-call" type="button">${ic('phone')} Call Customer</button>
        <div class="p-hide">${ic('lock')} Number Hide Rahega</div>
        <div class="p-msg"><input id="partnerMsg" type="text" maxlength="100" placeholder="Message customer... (optional)" value="${esc(b.msg || '')}" autocomplete="off">${ic('send')}</div>
        <div class="p-accept-row">
          <button class="p-quote-btn" data-action="send-quote" type="button">${ic('send')} Send Quote</button>
          <button class="p-accept" data-action="accept-booking" type="button">${ic('check')} Accept Booking</button>
        </div>
        <button class="p-reject-link" data-action="reject-booking" type="button">Booking reject karein</button>
      </div>
      <div class="secure-strip">${ic('help')} Aapka number hidden hai. Secure call Apna Mistri ke through lagani hogi.</div>`;
  }
  if (b.status === 'accepted' || b.status === 'onway') {
    const accepted = b.status === 'accepted';
    return `${pBrandline()}
      <div class="p-title-row"><h2>${accepted ? 'Booking Accepted' : 'On the Way'}</h2><span class="time-pill">${accepted ? 'Ab nikalne ke liye taiyar' : 'Customer ko update bheja'}</span></div>
      <div class="p-banner ${accepted ? '' : 'warm'}"><span class="b-ic">${ic(accepted ? 'check' : 'truck')}</span><div><strong>${accepted ? 'Booking Accepted!' : 'Aap raaste me hain'}</strong><small>${accepted ? 'Customer ko aapka accept mil gaya hai.' : 'Kaam poora hone par payment turant milega.'}</small></div></div>
      <div class="p-card">
        <div class="p-cust"><span class="avatar orange">${b.initials}</span><div><small>Customer</small><strong>${b.customer}</strong></div></div>
        <div class="p-loc">${ic('pin')} Shivaji Nagar, Chichola • ${shop.dist} km away</div>
        <div class="p-block">
          ${b.items.map(i => `<div class="row"><span>${i.name}</span><b>${money(i.price)}</b></div>`).join('')}
          <div class="row"><span>${ic('calendar')} Samay</span><b>${b.date} दिसंबर • ${b.time}</b></div>
          <div class="row total"><span>Total • ${estimateMins(b)} min ka kaam</span><b>${money(b.total)}</b></div>
        </div>
        <div class="p-actions">
          ${accepted
            ? `<button class="btn-orange" data-action="start-job" type="button">${ic('truck')} On the Way ${ic('arrow-right')}</button>`
            : `<button class="btn-green" data-action="complete-job" type="button">Kaam Poora Karein ${ic('check')}</button>`}
          <button class="p-call" data-action="partner-call" type="button">${ic('phone')} Call Customer</button>
        </div>
      </div>
      <div class="secure-strip">${ic('lock')} Customer ka number hidden hai. Call Apna Mistri ke through jayegi.</div>`;
  }
  if (b.status === 'quoted') {
    const q = b.quote || { amount: b.quoteAmount ?? b.total, mins: b.quoteMins ?? estimateMins(b), msg: b.msg || '' };
    return `${pBrandline()}
      <div class="p-title-row"><h2>Quote Bheja Gaya</h2><span class="time-pill">Customer approval ka intezaar</span></div>
      <div class="p-banner warm"><span class="b-ic">${ic('send')}</span><div><strong>Quote customer ko mil gaya</strong><small>Approve hone par booking confirm hogi.</small></div></div>
      <div class="p-card">
        <div class="p-cust"><span class="avatar orange">${b.initials}</span><div><small>Customer</small><strong>${b.customer}</strong></div></div>
        <div class="p-loc">${ic('pin')} Shivaji Nagar, Chichola • ${shop.dist} km away</div>
        <div class="p-block">
          ${b.items.map(i => `<div class="row"><span>${i.name}</span><b>${money(i.price)}</b></div>`).join('')}
          <div class="row"><span>${ic('calendar')} Samay</span><b>${b.date} दिसंबर • ${b.time}</b></div>
          <div class="row total"><span>Naya quote • ${q.mins} min</span><b>${money(q.amount)}</b></div>
        </div>
        ${q.msg ? `<div class="quote-msg">“${esc(q.msg)}”</div>` : ''}
        <div class="p-actions">
          <button class="p-call" data-action="withdraw-quote" type="button">${ic('edit')} Quote Badlein</button>
          <button class="p-call" data-action="partner-call" type="button">${ic('phone')} Call Customer</button>
        </div>
      </div>
      <div class="secure-strip">${ic('help')} Customer quote approve karega tabhi naya price lagega.</div>`;
  }
  if (b.status === 'rejected') {
    return `${pBrandline()}
      <div class="p-title-row"><h2>Booking Reject</h2><span class="time-pill">Customer ko update mil gaya</span></div>
      <div class="p-empty">
        <div class="big-ic">${ic('x')}</div>
        <h3>Booking reject ho gayi</h3>
        <p>Customer ab dusra mistri chun sakta hai. Nayi booking aane par yahan turant dikhegi.</p>
        <button class="btn-orange" data-action="simulate-booking" type="button">${ic('spark')} Nayi demo booking bhejein</button>
      </div>
      <div class="secure-strip">${ic('shield')} Achhi rating aur verification se aapko aur bookings milti hain.</div>`;
  }
  return `${pBrandline()}
    <div class="p-title-row"><h2>Payment Mila!</h2><span class="time-pill">Aaj ki earning</span></div>
    <div class="payment-card">
      <div class="success-ring small">${ic('check')}</div>
      <h2>Payment Mila!</h2>
      <p>${b.customer} ne UPI se payment kar diya. Amount turant wallet me add ho gaya.</p>
      <div class="earn-big">${money(b.total)}</div>
      <div class="earn-label">Aapki total earning</div>
      <div class="pay-split"><div><span>Customer paid</span><b>${money(b.total)}</b></div><div><span>Platform fee</span><b>₹0</b></div></div>
      <button class="btn-green w100" data-action="partner-earnings" type="button">Earnings Dekhein ${ic('arrow-right')}</button>
    </div>
    <div class="secure-strip">${ic('shield')} Payment successful • Paisa aapke wallet me credit ho gaya hai.</div>`;
}
function viewPartner() {
  const b = state.booking;
  const shop = b ? SHOPS[b.shopId] : (state.shopId && SHOPS[state.shopId] ? SHOPS[state.shopId] : SHOPS.rahul);
  const tab = state.partnerTab;
  if (tab === 'register') return partnerJoinView();
  let body = '';
  if (tab === 'home') {
    body = partnerHomeBody(b, shop);
  } else if (tab === 'bookings') {
    body = `${pBrandline()}<div class="p-title-row"><h2>Bookings</h2><span class="time-pill">${b ? '1 booking' : '0 booking'}</span></div>`;
    body += b
      ? `<div class="p-card" style="margin-bottom:9px">
          <div class="bc-top"><small>#${b.id}</small><span class="status-pill ${STATUS_META[b.status].cls}">${STATUS_META[b.status].label}</span></div>
          <div class="p-cust"><span class="avatar orange">${b.initials}</span><div><small>Customer</small><strong>${b.customer}</strong></div></div>
          <div class="p-block">
            ${b.items.map(i => `<div class="row"><span>${i.name}</span><b>${money(i.price)}</b></div>`).join('')}
            <div class="row"><span>${ic('calendar')} ${b.date} दिसंबर • ${b.time}</span><b>${shop.dist} km</b></div>
            <div class="row total"><span>Total</span><b>${money(b.total)}</b></div>
          </div>
          <button class="p-call" data-action="partner-open" type="button">Booking Kholein ${ic('arrow-right')}</button>
        </div>`
      : `<div class="p-empty"><div class="big-ic">${ic('calendar')}</div><h3>Koi booking nahi</h3><p>Nayi booking aane par yahan dikhegi.</p></div>`;
  } else if (tab === 'rates') {
    body = partnerRatesBody(shop);
  } else if (tab === 'earnings') {
    const done = b && b.status === 'completed';
    const earned = done ? b.total : 0;
    body = `${pBrandline()}<div class="p-title-row"><h2>Earnings</h2><span class="time-pill">Aaj ka hisaab</span></div>
      <div class="earn-hero">
        <small>Aaj ki kamai</small>
        <div class="amount">${money(earned)}</div>
        <div class="earn-meta"><div>Jobs poore<b>${done ? 1 : 0}</b></div><div>Platform fee<b>₹0</b></div><div>Rating<b>4.8 ★</b></div></div>
      </div>
      <div class="pay-list">
        <h3>Recent payments</h3>
        ${done
          ? `<div class="pay-row"><span class="pr-ic">${ic('check')}</span><div><strong>${b.customer}</strong><small>#${b.id} • ${b.items.map(i => i.name).join(' + ')}</small></div><span class="pay-amt">+${money(b.total)}</span></div>`
          : `<div class="pay-empty">Abhi koi payment nahi mila. Booking complete karne par amount yahan turant add hoga.</div>`}
      </div>
      <p class="p-note">Demo data • Real app me payout har kaam ke baad wallet me aayega.</p>`;
  } else {
    body = `${pBrandline()}<div class="p-title-row"><h2>Partner Support</h2><span class="time-pill">Hum yahan hain</span></div>
      <button class="help-card" data-action="open-join" type="button"><span class="h-ic">${ic('store')}</span><div><strong>Naya dukaan register karein</strong><small>2 minute me partner banein</small></div><span class="chev">${ic('chev')}</span></button>
      <button class="help-card" data-action="support" type="button"><span class="h-ic">${ic('phone')}</span><div><strong>Partner helpline</strong><small>Booking, payment ya customer problem</small></div><span class="chev">${ic('chev')}</span></button>
      <button class="help-card" data-action="support" type="button"><span class="h-ic">${ic('wallet')}</span><div><strong>Payment & payout</strong><small>Earnings aur settlement se jude sawal</small></div><span class="chev">${ic('chev')}</span></button>
      <button class="help-card" data-action="support" type="button"><span class="h-ic">${ic('shield')}</span><div><strong>Account & verification</strong><small>Documents aur profile update</small></div><span class="chev">${ic('chev')}</span></button>
      <div class="p-note">Apna Mistri Partner App • Demo</div>`;
  }
  return `${partnerHeader(shop)}<div class="view-scroll partner enter"><div class="partner-wrap">${body}</div></div>${partnerNav(tab)}`;
}

/* ---------- Vendor rates, payment calculator & registration ---------- */
function partnerRatesBody(shop) {
  const krishi = shop.cat === 'Krishi';
  let items;
  if (krishi) items = ADMIN_RATE_ITEMS.map(x => ({ key: x.key, name: x.name, hi: x.hi, rate: state.partnerRates[x.key] ?? x.rate, unit: '/ghanta' }));
  else items = shop.services.map(s => ({ key: shop.id + ':' + s.id, name: s.name, hi: s.hi, rate: (state.partnerRates[shop.id + ':' + s.id] ?? s.price), unit: '/kaam' }));
  const icons = krishi ? ['tractor', 'leaf', 'tractor', 'wrench', 'wrench'] : ['wrench', CATS[shop.cat].icon, 'check'];
  const rows = items.map((r, i) => `<div class="rate-edit-row">
      <span class="re-ic ${i % 2 ? 'green' : ''}">${ic(icons[i % icons.length])}</span>
      <div class="re-txt"><strong>${r.name}</strong><small>${r.hi}</small></div>
      <label class="re-field"><span>₹</span><input type="number" min="0" max="99999" value="${r.rate}" data-rate-key="${esc(r.key)}" aria-label="${esc(r.name)} rate"><small>${r.unit}</small></label>
    </div>`).join('');
  let calc = '';
  if (krishi) {
    const m = Math.max(15, Math.min(480, Number(state.calcMins) || 90));
    const item = ADMIN_RATE_ITEMS.find(x => x.key === state.calcService) || ADMIN_RATE_ITEMS[0];
    const rate = state.partnerRates[item.key] ?? item.rate;
    const h = Math.round(m / 6) / 10;
    const total = Math.round((m / 60) * rate);
    calc = `<div class="rate-calc">
      <div class="rc-head"><span class="rc-ic">${ic('check')}</span><div><strong>Kaam Khatam — Payment</strong><small>Payment calculation taiyaar hai</small></div></div>
      <div class="rc-box">
        <div class="rc-row"><span>Malik ne dala kaam ka samay</span><b><input id="calcMins" type="number" min="15" max="480" step="5" value="${m}"> minute</b></div>
        <div class="rc-row"><span>Service</span><select id="calcService">${ADMIN_RATE_ITEMS.map(x => `<option value="${x.key}" ${x.key === item.key ? 'selected' : ''}>${x.name} — ₹${state.partnerRates[x.key] ?? x.rate}/ghanta</option>`).join('')}</select></div>
      </div>
      <div class="calc-strip"><span>Payment Calculation</span><b id="calcHoursLabel">${m} minute = ${h} ghanta</b><strong id="calcLine">${h} × ₹${rate} = ₹${total}</strong></div>
      <div class="calc-total"><small>Total Payment</small><div><span>₹</span><b id="calcTotal">${total.toLocaleString('en-IN')}</b></div><em>Amount auto-calculated</em></div>
      <button class="btn-orange w100" data-action="send-payment" type="button">₹→ Payment Bhejo</button>
      <button class="btn-outline w100" data-action="receipt" type="button" style="margin-top:7px">${ic('download')} Raseed Download Karein</button>
    </div>`;
  } else {
    calc = `<div class="rate-calc simple">
      <div class="rc-head"><span class="rc-ic">${ic('wallet')}</span><div><strong>Payment Bhejein</strong><small>Customer UPI se pay karega, paisa wallet me aayega</small></div></div>
      <button class="btn-orange w100" data-action="send-payment" type="button">₹→ Payment Link Bhejein</button>
    </div>`;
  }
  return `${pBrandline()}<div class="p-title-row"><h2>Apna Rate Dalein</h2><span class="time-pill">${krishi ? 'Prati ghanta' : 'Prati kaam'}</span></div>
    <div class="rates-intro">${ic('edit')} Apne services ke liye rate set karein. Customer ko wahi rate dikhega.</div>
    <div class="rate-edit-list">${rows}</div>
    <button class="btn-green w100" data-action="save-rates" type="button">Rates Save Karein ${ic('check')}</button>
    ${calc}`;
}
function updateCalcPreview() {
  const minsEl = $('#calcMins'), svcEl = $('#calcService');
  if (!minsEl || !svcEl) return;
  const m = Math.max(15, Math.min(480, Number(minsEl.value) || 90));
  state.calcMins = m;
  state.calcService = svcEl.value;
  const item = ADMIN_RATE_ITEMS.find(x => x.key === state.calcService) || ADMIN_RATE_ITEMS[0];
  const rate = state.partnerRates[item.key] ?? item.rate;
  const h = Math.round(m / 6) / 10;
  const total = Math.round((m / 60) * rate);
  const a = $('#calcHoursLabel'), b = $('#calcLine'), c = $('#calcTotal');
  if (a) a.textContent = `${m} minute = ${h} ghanta`;
  if (b) b.textContent = `${h} × ₹${rate} = ₹${total}`;
  if (c) c.textContent = total.toLocaleString('en-IN');
}
function savePartnerRates(shop) {
  const sc = $('.view-scroll', appEl); const top = sc ? sc.scrollTop : 0;
  if (shop.cat !== 'Krishi') {
    shop.services.forEach(s => {
      const v = state.partnerRates[shop.id + ':' + s.id];
      if (v != null) s.price = Number(v) || 0;
    });
  }
  render({ scrollTop: top });
  toast('Rates save ho gaye. Customer ko naye rate dikhenge.');
}
function submitJoin() {
  const shopName = (state.joinName || '').trim();
  const owner = (state.joinOwner || '').trim();
  const mobile = (state.joinMobile || '').trim();
  if (!shopName || !owner || !mobile) { toast('Dukaan ka naam, aapka naam aur mobile number bharein.'); return; }
  if (!/^[0-9 ]{10,12}$/.test(mobile)) { toast('Sahi 10 digit mobile number likhein.'); return; }
  const cat = state.joinCat;
  const c = CATS[cat];
  const template = SHOPS[c.providers[0]];
  const id = 'new_' + Date.now();
  SHOPS[id] = {
    name: shopName, cat, icon: c.icon, tone: c.tone, dist: 0.6, rating: 4.5, reviews: 0, jobs: '0+',
    area: state.joinLocation || 'Chichola', open: true, image: null, tag: 'Naya partner',
    services: template.services.map(s => ({ ...s })), reviewList: DEFAULT_REVIEWS
  };
  state.admin.partners.unshift({ id, name: shopName, owner, cat, area: state.joinLocation || 'Chichola', phone: mobile, rating: 4.5, verified: false, jobs: 0 });
  state.shopId = id;
  state.booking = null;
  state.partnerTab = 'home';
  state.joinName = ''; state.joinOwner = ''; state.joinMobile = '';
  render();
  toast('Registration ho gayi! Admin verification ka intezaar hai.');
}
function partnerJoinView() {
  const chips = Object.keys(CATS).map(k => `<button class="join-chip ${state.joinCat === k ? 'active' : ''}" data-join-cat="${k}" type="button"><span>${ic(CATS[k].icon)}</span>${k === 'Bike' ? 'Bike' : k}</button>`).join('');
  return `<div class="subhead grad">
      <button class="icon-btn" data-action="join-back" type="button">${ic('arrow-left')}</button>
      <div class="brand-inline">${ic('wrench')} Dukaan Wala Judein</div>
      <span class="sub-right">${ic('store')}</span>
    </div>
    <div class="view-scroll enter">
      <div class="join-wrap">
        <div class="join-tip">${ic('edit')} Apni dukaan register karein — 2 min mein</div>
        <label class="join-label">Dukan ka Naam</label>
        <div class="join-field">${ic('edit')}<input id="joinName" type="text" maxlength="40" placeholder="Jaise: Mishra Electrical Works" value="${esc(state.joinName)}" autocomplete="off"></div>
        <label class="join-label">Aapka Naam</label>
        <div class="join-field">${ic('user')}<input id="joinOwner" type="text" maxlength="40" placeholder="Jaise: Rajesh Kumar" value="${esc(state.joinOwner)}" autocomplete="off"></div>
        <label class="join-label">Kaam Chunein <small>Apna kaam/service select karein</small></label>
        <div class="join-chips">${chips}</div>
        <label class="join-label">Apna Location</label>
        <div class="join-field">${ic('pin')}<select id="joinLocation">${['Chichola', 'Nehru Nagar', 'Shivaji Nagar', 'Junwani', 'Khempur'].map(x => `<option ${state.joinLocation === x ? 'selected' : ''}>${x}</option>`).join('')}</select></div>
        <label class="join-label">Mobile Number</label>
        <div class="join-field phone"><span>+91</span><input id="joinMobile" type="tel" maxlength="12" placeholder="98765 43210" value="${esc(state.joinMobile)}" inputmode="numeric" autocomplete="off">${ic('phone')}</div>
        <div class="join-note">${ic('shield')} Aapka number customer ko nahi dikhega, sirf CALL button dikhega.</div>
      </div>
    </div>
    <div class="sticky-foot"><p class="foot-note">Register karke aap Terms & Privacy Policy se sahmat hain</p><button class="btn-green w100" data-action="join-submit" type="button">Judein - Join Karein ${ic('arrow-right')}</button></div>`;
}
/* ---------- Admin Panel ---------- */
const ADMIN_STATUS = {
  new: { l: 'New', c: 'new' }, quoted: { l: 'Quote Sent', c: 'new' }, accepted: { l: 'Accepted', c: 'accepted' },
  onway: { l: 'On the Way', c: 'inprogress' }, completed: { l: 'Completed', c: 'completed' }, rejected: { l: 'Rejected', c: 'new' }
};
function adminBookings() {
  const list = [];
  const b = state.booking;
  if (b) {
    const shop = SHOPS[b.shopId];
    const amt = b.quote && b.status === 'quoted' ? b.quote.amount : b.total;
    list.push({ ...b, live: true, shopName: shop ? shop.name : 'Mistri', serviceNames: b.items.map(i => i.name).join(' + '), amount: amt, platformFee: b.platformFee ?? 0 });
  }
  state.admin.seeded.forEach(x => {
    const shop = SHOPS[x.shopId];
    list.push({ ...x, live: false, shopName: shop ? shop.name : 'Mistri', serviceNames: x.items.map(i => i.name).join(' + '), amount: x.total });
  });
  return list;
}
function adminFee(b, rate) { return b.live ? (b.platformFee || 0) : Math.round(b.total * rate / 100); }
function getAdminStats() {
  const rate = Number(state.admin.commission) || 0;
  const all = adminBookings();
  const valid = all.filter(b => b.status !== 'rejected');
  const gmv = valid.reduce((s, b) => s + b.amount, 0);
  const completed = all.filter(b => b.status === 'completed');
  const commission = completed.reduce((s, b) => s + adminFee(b, rate), 0);
  const payoutTotal = completed.reduce((s, b) => s + b.amount - adminFee(b, rate), 0);
  const pendingPayout = all.filter(b => b.status === 'accepted' || b.status === 'onway').reduce((s, b) => s + b.amount - adminFee(b, rate), 0);
  return {
    rate, all, gmv, commission, payoutTotal, pendingPayout, completed: completed.length,
    bookings: all.length,
    users: state.admin.customers.length + state.admin.partners.length,
    verifiedPartners: state.admin.partners.filter(p => p.verified).length,
    pendingPartners: state.admin.partners.filter(p => !p.verified).length
  };
}
function adminInitials(name) { return name.split(' ').slice(0, 2).map(w => w[0] || '').join('').toUpperCase(); }
function adminHeaderLine() { return `<div class="adm-crumb">${ic('shield')} Admin App • Apna Mistri Platform v1.0</div>`; }
function viewAdmin() {
  const tabs = [
    ['overview', 'grid', 'Overview', 'Dashboard'],
    ['users', 'user', 'Manage Users', 'Users'],
    ['bookings', 'calendar', 'Bookings', 'Bookings'],
    ['pricing', 'sliders', 'Pricing & Payout', 'Pricing & Payout'],
    ['reports', 'chart', 'Reports', 'Analytics & Reports']
  ];
  const cur = tabs.find(t => t[0] === state.adminTab) || tabs[0];
  const subs = {
    overview: 'Bhilai region ka live snapshot — bookings, revenue aur partners',
    users: 'Customers aur Dukaan Wala partners ko verify karein',
    bookings: 'Sab bookings, live status aur disputes ek jagah',
    pricing: 'Commission, service rates aur vendor payouts control karein',
    reports: 'Category mix, revenue trend aur reports download karein'
  };
  let content = '';
  if (state.adminTab === 'overview') content = adminOverview();
  else if (state.adminTab === 'users') content = adminUsers();
  else if (state.adminTab === 'bookings') content = adminBookingsTab();
  else if (state.adminTab === 'pricing') content = adminPricing();
  else content = adminReports();
  return `<div class="adm-shell">
    <aside class="adm-side">
      <div class="adm-logo"><span class="adm-logo-ic">${ic('wrench')}</span><div><b>APNA MISTRI</b><small>Admin App • v1.0</small></div></div>
      <div class="adm-region">${ic('pin')} Bhilai • Chhattisgarh</div>
      <nav class="adm-nav">${tabs.map(t => `<button class="adm-nav-btn ${state.adminTab === t[0] ? 'active' : ''}" data-admin-tab="${t[0]}" type="button">${ic(t[1])}<span>${t[2]}</span></button>`).join('')}</nav>
      <div class="adm-side-foot"><div class="adm-side-card"><b>3 Apps • Ek Platform</b><span>Customer • Dukaan Wala • Admin</span></div><small>Apna Mistri © 2026</small></div>
    </aside>
    <main class="adm-main">
      <header class="adm-top">
        <div><h1>${cur[3]}</h1><p>${subs[state.adminTab] || subs.overview}</p></div>
        <div class="adm-top-right"><span class="adm-date">${ic('calendar')} 18 Dec 2026</span><span class="avatar orange">AD</span></div>
      </header>
      <div class="adm-content">${content}</div>
    </main>
  </div>`;
}
function adminOverview() {
  const s = getAdminStats();
  const all = s.all;
  const week = [{ d: 'Mon', v: 1800 }, { d: 'Tue', v: 2400 }, { d: 'Wed', v: 2100 }, { d: 'Thu', v: 3100 }, { d: 'Fri', v: 2900 }, { d: 'Sat', v: 3600 }, { d: 'Sun', v: s.gmv }];
  const wmax = Math.max(...week.map(w => w.v), 1);
  const bars = week.map((w, i) => `<div class="adm-bar-col ${i === week.length - 1 ? 'today' : ''}"><span class="adm-bar-val">${i === week.length - 1 ? '₹' + w.v : ''}</span><div class="adm-bar-track"><i style="height:${Math.max(8, Math.round(w.v / wmax * 100))}%"></i></div><span class="adm-bar-label">${w.d}</span></div>`).join('');
  const recent = all.slice(0, 5).map(b => `<div class="adm-brow ${b.live ? 'live' : ''}">
      <div class="adm-bmain"><b>#${b.id} ${b.live ? '<span class="adm-live">LIVE</span>' : ''}</b><small>${b.customer} • ${b.serviceNames}</small></div>
      <div class="adm-bvendor">${b.shopName}</div>
      <b class="adm-bamt">${money(b.amount)}</b>
      <span class="status-pill ${ADMIN_STATUS[b.status].c}">${ADMIN_STATUS[b.status].l}</span>
    </div>`).join('');
  const pending = state.admin.partners.filter(p => !p.verified);
  const pendingRows = pending.length ? pending.slice(0, 3).map(p => `<div class="adm-vrow"><span class="avatar plain">${adminInitials(p.name)}</span><div><b>${p.name}</b><small>${p.cat} • ${p.area}</small></div><button class="adm-mini-btn" data-action="admin-verify-partner" data-id="${p.id}" type="button">Verify</button></div>`).join('') : `<div class="adm-empty">Sab partners verified hain.</div>`;
  return `<div class="adm-stats">
      <div class="adm-stat"><span class="adm-stat-ic orange">${ic('calendar')}</span><div><small>Total Bookings</small><b>${s.bookings}</b><em>${s.all.filter(b => b.live).length} live • aaj</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic green">${ic('wallet')}</span><div><small>Booking Value</small><b>${money(s.gmv)}</b><em>Aaj ka GMV</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic blue">${ic('chart')}</span><div><small>Commission (${s.rate}%)</small><b>${money(s.commission)}</b><em>${s.completed} completed jobs</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic navy">${ic('shield')}</span><div><small>Verified Partners</small><b>${s.verifiedPartners}<span>/${state.admin.partners.length}</span></b><em>${s.pendingPartners} verification pending</em></div></div>
    </div>
    <div class="adm-grid">
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Booking Value — is hafte</h3><small>Daily booking value (₹)</small></div><span class="adm-badge green">+18%</span></div>
          <div class="adm-bars">${bars}</div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Category Mix</h3><small>Aaj ke bookings</small></div><span class="adm-badge">${s.bookings} total</span></div>
          ${adminCategoryBars(s.all)}
        </div>
      </div>
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Recent Bookings</h3><small>Customer app + live demo se</small></div><button class="adm-link" data-admin-tab="bookings" type="button">Sab dekhein →</button></div>
          <div class="adm-blist">${recent}</div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Partner Verification</h3><small>Pending Dukaan Wala profiles</small></div><button class="adm-link" data-admin-tab="users" type="button">Users →</button></div>
          ${pendingRows}
        </div>
      </div>
    </div>`;
}
function adminCategoryBars(bookings) {
  const counts = {};
  bookings.forEach(b => { const shop = SHOPS[b.shopId]; const cat = shop ? shop.cat : 'Other'; counts[cat] = (counts[cat] || 0) + 1; });
  const max = Math.max(1, ...Object.values(counts));
  const colors = { Bike: '#e97b1e', Bijli: '#2f8f46', Plumber: '#2584ab', Washing: '#e9a23b', Krishi: '#4c9a3f' };
  return Object.keys(CATS).map(k => {
    const n = counts[k] || 0;
    return `<div class="adm-cat-row"><span class="adm-cat-name">${k}</span><div class="adm-cat-track"><i style="width:${n ? Math.max(10, n / max * 100) : 0}%;background:${colors[k]}"></i></div><b>${n}</b></div>`;
  }).join('');
}
function adminUsers() {
  const isCust = state.adminUsersTab === 'customers';
  const tabs = `<div class="adm-tabs"><button class="adm-tab ${isCust ? 'active' : ''}" data-admin-users-tab="customers" type="button">${ic('user')} Customers (${state.admin.customers.length})</button><button class="adm-tab ${!isCust ? 'active' : ''}" data-admin-users-tab="partners" type="button">${ic('store')} Dukaan Wala (${state.admin.partners.length})</button></div>`;
  const rows = isCust ? state.admin.customers.map(u => `<tr>
      <td><div class="adm-user"><span class="avatar plain">${adminInitials(u.name)}</span><b>${u.name}</b></div></td>
      <td>${u.phone}</td><td>${u.area}<small>Joined ${u.joined}</small></td>
      <td><span class="adm-pill ${u.verified ? 'ok' : 'wait'}">${u.verified ? 'Verified' : 'Pending'}</span></td>
      <td><button class="adm-mini-btn ${u.verified ? 'ghost' : ''}" data-action="admin-verify-customer" data-id="${u.id}" type="button">${u.verified ? 'View' : 'Verify'}</button></td>
    </tr>`).join('') : state.admin.partners.map(p => `<tr>
      <td><div class="adm-user"><span class="avatar plain">${adminInitials(p.name)}</span><div><b>${p.name}</b><small>${p.owner}</small></div></div></td>
      <td>${p.phone}</td><td>${p.cat} • ${p.area}<small>${p.jobs} jobs • ${p.rating} ★</small></td>
      <td><span class="adm-pill ${p.verified ? 'ok' : 'wait'}">${p.verified ? 'Verified' : 'Pending'}</span></td>
      <td><button class="adm-mini-btn ${p.verified ? 'ghost' : ''}" data-action="admin-verify-partner" data-id="${p.id}" type="button">${p.verified ? 'View' : 'Verify'}</button></td>
    </tr>`).join('');
  return `${adminHeaderLine()}${tabs}
    <div class="adm-card adm-table-card">
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>${isCust ? 'Customer' : 'Dukaan Wala'}</th><th>Contact</th><th>Location / Details</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div>
    <div class="adm-hint">${ic('shield')} Verified profiles ko customer app me “Verified Partner” badge milta hai. Pending partners 3 KM radius me nahi dikhte.</div>`;
}
function adminBookingsTab() {
  const all = adminBookings();
  const filters = [['all', 'All'], ['new', 'New'], ['accepted', 'Accepted'], ['onway', 'On the Way'], ['completed', 'Completed']];
  const f = state.adminFilter;
  const list = f === 'all' ? all : all.filter(b => f === 'new' ? (b.status === 'new' || b.status === 'quoted') : b.status === f);
  const tabs = `<div class="adm-filter-row">${filters.map(x => `<button class="adm-filter ${f === x[0] ? 'active' : ''}" data-admin-filter="${x[0]}" type="button">${x[1]}<span>${x[0] === 'all' ? all.length : all.filter(b => x[0] === 'new' ? (b.status === 'new' || b.status === 'quoted') : b.status === x[0]).length}</span></button>`).join('')}</div>`;
  const rows = list.length ? list.map(b => `<tr class="${b.live ? 'live-row' : ''}">
      <td><b>#${b.id}</b> ${b.live ? '<span class="adm-live">LIVE</span>' : ''}<small>${b.date} Dec • ${b.time}</small></td>
      <td>${b.customer}</td><td>${b.shopName}</td><td>${b.serviceNames}</td>
      <td><b>${money(b.amount)}</b><small>${b.live ? 'Launch offer • ₹0 fee' : 'Fee ' + money(adminFee(b, getAdminStats().rate))}</small></td>
      <td><span class="status-pill ${ADMIN_STATUS[b.status].c}">${ADMIN_STATUS[b.status].l}</span></td>
    </tr>`).join('') : `<tr><td colspan="6" class="adm-empty">Is filter me koi booking nahi.</td></tr>`;
  const disputes = [
    { id: 'DSP-2041', customer: 'Anjali Sharma', issue: 'Washing machine service ke baad extra charge', amt: 250 },
    { id: 'DSP-2042', customer: 'Ramesh Kumar', issue: 'Mistri late pahuncha — refund request', amt: 300 }
  ];
  const disputeRows = disputes.map(d => {
    const done = !!state.admin.disputes[d.id];
    return `<div class="adm-dispute ${done ? 'done' : ''}"><span class="adm-d-ic">${ic(done ? 'check' : 'help')}</span><div><b>${d.id} • ${d.customer}</b><small>${d.issue} • ${money(d.amt)}</small></div><button class="adm-mini-btn ${done ? 'ghost' : ''}" data-action="admin-resolve" data-id="${d.id}" type="button">${done ? 'Resolved' : 'Resolve'}</button></div>`;
  }).join('');
  return `${adminHeaderLine()}${tabs}
    <div class="adm-card adm-table-card">
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Booking</th><th>Customer</th><th>Dukaan Wala</th><th>Service</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div>
    <div class="adm-card adm-disputes">
      <div class="adm-card-head"><div><h3>Disputes & Support</h3><small>Customer complaints ko resolve karein</small></div><span class="adm-badge orange">${disputes.filter(d => !state.admin.disputes[d.id]).length} open</span></div>
      ${disputeRows}
    </div>`;
}
function adminPricing() {
  const s = getAdminStats();
  const priceRows = [
    ['rahul', 'puncture', 'Bike — Puncture', '/job'], ['rahul', 'fullservice', 'Bike — Full Service', '/job'],
    ['suresh', 'nal', 'Plumber — Nal Repair', '/job'], ['sharma', 'service', 'Washing — Full Service', '/job'],
    ['kisan_ramesh', 'jutai', 'Krishi — Jutai (Tractor)', '/acre']
  ].map(([shopId, sid, label, unit]) => {
    const svc = SHOPS[shopId].services.find(x => x.id === sid);
    return `<div class="adm-price-row"><div><b>${label}</b><small>${SHOPS[shopId].name}</small></div><label class="adm-price-field"><span>₹</span><input type="number" min="0" max="99999" value="${svc.price}" data-price-shop="${shopId}" data-price-service="${sid}" aria-label="${label} price"><em>${unit}</em></label></div>`;
  }).join('');
  const preview = Math.round(1000 * s.rate / 100);
  return `${adminHeaderLine()}<div class="adm-grid pricing">
    <div class="adm-col">
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Commission & Pricing Rules</h3><small>Future bookings par lagu hoga</small></div><span class="adm-badge">Live</span></div>
        <div class="adm-comm-row"><label>Platform commission</label><div class="adm-comm-field"><input id="commissionInput" type="number" min="0" max="30" step="1" value="${s.rate}" aria-label="Commission percent"><span>%</span></div></div>
        <div class="adm-comm-chips">${[5, 10, 15].map(v => `<button class="adm-chip ${s.rate === v ? 'active' : ''}" data-admin-commission="${v}" type="button">${v}%</button>`).join('')}<span>₹1,000 booking → platform ${money(preview)} • vendor ${money(1000 - preview)}</span></div>
        <div class="adm-rule-note">${ic('shield')} Customer demo booking “Launch Offer” par hai, isliye uspar platform fee ₹0 hai. Nayi bookings par ${s.rate}% commission lagega.</div>
        <button class="adm-btn orange" data-action="admin-save-rules" type="button">${ic('check')} Rules Save Karein</button>
      </div>
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Service Price Control</h3><small>Rate badalne par customer app me turant update hoga</small></div></div>
        <div class="adm-price-list">${priceRows}</div>
      </div>
    </div>
    <div class="adm-col">
      <div class="adm-card payout-card">
        <div class="adm-card-head"><div><h3>Payout Summary</h3><small>Completed jobs ka hisaab</small></div><span class="adm-badge ${state.admin.payoutProcessed ? 'green' : 'orange'}">${state.admin.payoutProcessed ? 'Processed' : 'Pending'}</span></div>
        <div class="adm-pay-big"><small>Vendor payout (ready)</small><b>${money(s.payoutTotal)}</b><span>${s.completed} completed jobs ke baad</span></div>
        <div class="adm-pay-rows">
          <div><span>Platform commission (${s.rate}%)</span><b>${money(s.commission)}</b></div>
          <div><span>Pending jobs payout</span><b>${money(s.pendingPayout)}</b></div>
          <div><span>Active vendors</span><b>${s.verifiedPartners}</b></div>
        </div>
        <button class="adm-btn ${state.admin.payoutProcessed ? 'ghost' : 'green'}" data-action="admin-run-payout" type="button">${ic(state.admin.payoutProcessed ? 'check' : 'send')} ${state.admin.payoutProcessed ? 'Payouts Processed' : 'Payouts Process Karein'}</button>
        <p class="adm-pay-note">Demo data • Real app me UPI settlement 24 ghante me hota hai.</p>
      </div>
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Payout Rule</h3><small>Vendor earnings ka formula</small></div></div>
        <div class="adm-formula"><span>Customer payment</span><i>−</i><span>Platform commission</span><i>=</i><b>Vendor payout</b></div>
        <div class="adm-hint" style="margin:0">${ic('help')} Dispute hone par payout roka ja sakta hai. Admin panel se booking status aur disputes dono track hote hain.</div>
      </div>
    </div>
  </div>`;
}
function adminReports() {
  const s = getAdminStats();
  const svc = {};
  s.all.forEach(b => b.items.forEach(i => { svc[i.name] = (svc[i.name] || 0) + (Number(i.price) || 0); }));
  const top = Object.keys(svc).sort((a, b) => svc[b] - svc[a]).slice(0, 5);
  const topMax = Math.max(1, ...top.map(k => svc[k]));
  const topRows = top.map(k => `<div class="adm-cat-row"><span class="adm-cat-name wide">${k}</span><div class="adm-cat-track"><i style="width:${Math.max(10, svc[k] / topMax * 100)}%;background:linear-gradient(90deg,#2b8a4b,#74bb61)"></i></div><b>${money(svc[k])}</b></div>`).join('');
  return `${adminHeaderLine()}<div class="adm-grid">
    <div class="adm-col">
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Bookings by Category</h3><small>Aaj ka demand mix</small></div><button class="adm-link" data-admin-tab="bookings" type="button">Bookings →</button></div>
        ${adminCategoryBars(s.all)}
      </div>
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Top Services by Value</h3><small>Booking value ke hisaab se</small></div></div>
        <div class="adm-cat-list">${topRows}</div>
      </div>
    </div>
    <div class="adm-col">
      <div class="adm-card report-hero">
        <small>Aaj ka platform report</small>
        <div class="report-big">${money(s.gmv)}</div>
        <p>Booking value • ${s.bookings} bookings • ${s.verifiedPartners} verified partners</p>
        <div class="report-split"><div><span>Commission</span><b>${money(s.commission)}</b></div><div><span>Vendor payout</span><b>${money(s.payoutTotal)}</b></div></div>
      </div>
      <div class="adm-card">
        <div class="adm-card-head"><div><h3>Reports Download</h3><small>Demo export buttons</small></div></div>
        <button class="adm-report-btn" data-action="admin-export" data-kind="Bookings CSV" type="button"><span>${ic('file')}</span><div><b>Bookings Report</b><small>CSV • Aaj ka data</small></div>${ic('download')}</button>
        <button class="adm-report-btn" data-action="admin-export" data-kind="Payout CSV" type="button"><span>${ic('wallet')}</span><div><b>Payout Report</b><small>CSV • Commission + vendor payout</small></div>${ic('download')}</button>
        <button class="adm-report-btn" data-action="admin-export" data-kind="Analytics PDF" type="button"><span>${ic('chart')}</span><div><b>Analytics Summary</b><small>PDF • Category & revenue</small></div>${ic('download')}</button>
      </div>
    </div>
  </div>`;
}

/* ---------- Side panel / steps ---------- */
const STEPS = [
  null,
  { title: 'Local service, ek tap par', text: 'Chichola me apni zaroorat ki service chunein.' },
  { title: '3 KM ke andar verified mistri', text: 'Distance, rating aur completed jobs — sab saaf.' },
  { title: 'Rate pehle se transparent', text: 'Puncture ₹50, Full Service ₹250. Koi surprise nahi.' },
  { title: 'Kaam chunein, total dekhein', text: 'Puncture + Full Service ka total turant ₹300.' },
  { title: 'Apni date aur time chunein', text: 'Slot availability ke saath booking confirm karein.' },
  { title: 'Booking confirm, number hidden', text: 'Mistri ko booking milti hai. Call secure rehta hai.' },
  { title: 'Vendor app par nayi booking', text: 'Rumlal Shori • Shivaji Nagar • 1.2 km away. Quote bhejein ya accept karein.' },
  { title: 'Accept karein, kaam poora karein', text: 'On the Way se payment tak — ₹300 wallet me turant.' },
  { title: 'Admin panel: sab kuch live', text: 'Bookings, users, commission aur payouts — ek dashboard me.' },
  { title: 'Ek platform, teen apps.', text: 'Customer app, Dukaan Wala app aur Admin panel — sab live connected.' }
];
let autoBtn, roleBtn, adminBtn, adminStage, stepCount, stepTitle, stepText, stepBar, outro, tapDot;
let demoToken = 0;

function setStep(n) {
  n = Math.max(1, Math.min(STEPS.length - 1, n));
  stepCount.textContent = String(n).padStart(2, '0') + ' / ' + String(STEPS.length - 1).padStart(2, '0');
  stepTitle.textContent = STEPS[n].title;
  stepText.textContent = STEPS[n].text;
  stepBar.style.width = (n / (STEPS.length - 1) * 100) + '%';
}
function syncSide() {
  if (state.demoRunning || outro.classList.contains('show')) return;
  let n = 1;
  if (state.role === 'admin') {
    n = 9;
  } else if (state.role === 'partner') {
    if (state.partnerTab === 'earnings' || state.partnerTab === 'bookings' || state.partnerTab === 'rates' || state.partnerTab === 'register') n = state.booking ? 8 : 7;
    else n = (!state.booking || state.booking.status === 'new') ? 7 : 8;
  } else {
    const map = { home: 1, list: 2, detail: 3, select: 4, schedule: 5, summary: 6, confirmed: 6, bookings: 6, help: 6 };
    n = map[state.view] || 1;
  }
  setStep(n);
}
function updateChrome() {
  autoBtn.innerHTML = state.demoRunning ? '■ Stop demo' : ic('play', 'fill') + ' Play auto demo';
  roleBtn.textContent = state.role === 'customer' ? 'Vendor view →' : 'Customer view →';
  adminBtn.innerHTML = state.role === 'admin' ? ic('check') + ' Admin panel' : 'Admin panel →';
  adminBtn.classList.toggle('active-role', state.role === 'admin');
}
function toast(msg) {
  const phoneToast = $('#toast'), adminToast = $('#toastAdmin');
  if (!phoneToast) return;
  const isAdmin = state.role === 'admin';
  const el = isAdmin ? adminToast : phoneToast;
  const other = isAdmin ? phoneToast : adminToast;
  if (other) other.classList.remove('show');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  const mine = el;
  toastTimer = setTimeout(() => mine.classList.remove('show'), 2800);
}
function fitStage() {
  const h = window.innerHeight, w = window.innerWidth;
  const s = Math.max(.55, Math.min(.97, (h - 40) / 728, w <= 900 ? (w - 16) / 384 : 1));
  $('.stage').style.setProperty('--phone-scale', s.toFixed(4));
}

/* ---------- Render ---------- */
function render(opts = {}) {
  if (!appEl) return;
  const showcase = $('.showcase');
  showcase.classList.toggle('admin-mode', state.role === 'admin');
  document.body.dataset.role = state.role;
  if (state.role === 'admin') {
    adminStage.innerHTML = viewAdmin();
    resetOuterScroll();
    updateChrome();
    syncSide();
    return;
  }
  const views = { home: viewHome, list: viewList, detail: viewDetail, select: viewSelect, schedule: viewSchedule, summary: viewSummary, confirmed: viewConfirmed, bookings: viewBookings, help: viewHelp };
  const body = state.role === 'partner' ? viewPartner() : (views[state.view] || viewHome)();
  appEl.innerHTML = statusBar() + body;
  if (opts.scrollTop) {
    const sc = $('.view-scroll', appEl);
    if (sc) sc.scrollTop = opts.scrollTop;
  }
  resetOuterScroll();
  updateChrome();
  syncSide();
}
function resetOuterScroll() {
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  const sc = $('.showcase');
  if (sc) sc.scrollTop = 0;
}
function centerInScroller(el) {
  const sc = el.closest('.view-scroll');
  if (!sc) return;
  const er = el.getBoundingClientRect(), sr = sc.getBoundingClientRect();
  const visible = er.top >= sr.top + 10 && er.bottom <= sr.bottom - 10;
  if (!visible && er.height <= sr.height - 20) {
    sc.scrollTop += (er.top - sr.top) - (sr.height - er.height) / 2;
  }
}
function go(where) {
  if (where === 'home') state.view = 'home';
  else if (where === 'bookings') state.view = 'bookings';
  else if (where === 'help') state.view = 'help';
  render();
}
function goBack() {
  const map = { list: 'home', detail: 'list', select: 'detail', schedule: 'select', summary: 'schedule' };
  state.view = map[state.view] || 'home';
  render();
}
function toggleRole() {
  if (state.role === 'customer') {
    state.role = 'partner';
    state.partnerTab = 'home';
  } else {
    state.role = 'customer';
    state.view = state.booking ? 'bookings' : 'home';
  }
  render();
}
function toggleAdmin() {
  if (state.role === 'admin') {
    state.role = 'customer';
    state.view = state.booking ? 'bookings' : 'home';
  } else {
    state.role = 'admin';
    state.adminTab = 'overview';
  }
  render();
}
function simulateBooking() {
  state.booking = {
    id: 'AM-' + Math.floor(10000 + Math.random() * 89999),
    shopId: 'rahul', customer: 'Rumlal Shori', initials: 'RS',
    items: [{ id: 'puncture', name: 'Puncture', price: 50 }, { id: 'fullservice', name: 'Full Service', price: 250 }],
    total: 300, eta: 45, quoteAmount: 300, quoteMins: 45, msg: '', date: '18', time: '11:00 AM', status: 'new', problem: 'Puncture + full service'
  };
  state.partnerTab = 'home';
  render();
  toast('Nayi demo booking aa gayi!');
}

/* ---------- Events inside phone ---------- */
function handleAppInput(e) {
  const t = e.target; if (!t) return;
  if (t.id === 'problemInput') { state.problem = t.value; return; }
  if (t.id === 'quoteAmount' && state.booking) { state.booking.quoteAmount = Math.max(0, Number(t.value) || 0); return; }
  if (t.id === 'quoteMins' && state.booking) { state.booking.quoteMins = Math.max(10, Number(t.value) || 10); return; }
  if (t.id === 'partnerMsg' && state.booking) { state.booking.msg = t.value; return; }
  if (t.dataset && t.dataset.rateKey) { state.partnerRates[t.dataset.rateKey] = Math.max(0, Number(t.value) || 0); updateCalcPreview(); return; }
  if (t.id === 'calcMins' || t.id === 'calcService') { updateCalcPreview(); return; }
  if (t.id === 'commissionInput') { state.admin.commission = Math.max(0, Math.min(30, Number(t.value) || 0)); return; }
  if (t.dataset && t.dataset.joinField) { state['join' + t.dataset.joinField] = t.value; return; }
}
function handleFieldChange(e) {
  const t = e.target; if (!t) return;
  if (t.dataset && t.dataset.priceShop) {
    const shop = SHOPS[t.dataset.priceShop];
    const svc = shop && shop.services.find(s => s.id === t.dataset.priceService);
    if (svc) { svc.price = Math.max(0, Number(t.value) || 0); toast(`${svc.name} ka naya rate ${money(svc.price)} set ho gaya.`); }
  }
  if (t.id === 'commissionInput') { state.admin.commission = Math.max(0, Math.min(30, Number(t.value) || 0)); render(); }
}
function handleAppClick(e) {
  const t = e.target.closest('[data-action],[data-open-cat],[data-open-shop],[data-toggle-service],[data-pick-date],[data-pick-time],[data-nav],[data-pnav],[data-range],[data-admin-tab],[data-admin-users-tab],[data-admin-filter],[data-admin-commission],[data-join-cat]');
  if (!t) return;
  const inAdmin = adminStage.contains(t);
  if (!inAdmin && !appEl.contains(t)) return;
  if (t.dataset.adminTab) { state.adminTab = t.dataset.adminTab; render(); return; }
  if (t.dataset.adminUsersTab) { state.adminUsersTab = t.dataset.adminUsersTab; render(); return; }
  if (t.dataset.adminFilter) { state.adminFilter = t.dataset.adminFilter; render(); return; }
  if (t.dataset.adminCommission) { state.admin.commission = Number(t.dataset.adminCommission); render(); return; }
  if (t.dataset.joinCat) { state.joinCat = t.dataset.joinCat; render(); return; }
  if (t.dataset.nav) return go(t.dataset.nav);
  if (t.dataset.pnav) { state.partnerTab = t.dataset.pnav; render(); return; }
  if (t.dataset.openCat) { state.cat = t.dataset.openCat; state.range = 3; state.view = 'list'; render(); return; }
  if (t.dataset.openShop) { state.shopId = t.dataset.openShop; state.picked = {}; state.problem = ''; state.fav = false; state.view = 'detail'; render(); return; }
  if (t.dataset.range) { state.range = Number(t.dataset.range); render(); return; }
  if (t.dataset.toggleService) {
    const sc = $('.view-scroll', appEl); const top = sc ? sc.scrollTop : 0;
    state.picked[t.dataset.toggleService] = !state.picked[t.dataset.toggleService];
    render({ scrollTop: top });
    return;
  }
  if (t.dataset.pickDate) { state.date = t.dataset.pickDate; render(); return; }
  if (t.dataset.pickTime) { state.time = t.dataset.pickTime; render(); return; }
  const b = state.booking;
  const action = t.dataset.action;
  switch (action) {
    case 'back': goBack(); break;
    case 'call': toast(`Secure call lag rahi hai${t.dataset.name ? ' — ' + t.dataset.name : ''}… aapka number hidden rahega.`); break;
    case 'whatsapp': toast('WhatsApp chat khul rahi hai… (demo)'); break;
    case 'search-demo': toast('Niche service card par tap karein — jaise Bike Repair.'); break;
    case 'fav': {
      state.fav = !state.fav;
      const sc = $('.view-scroll', appEl); const top = sc ? sc.scrollTop : 0;
      render({ scrollTop: top });
      toast(state.fav ? 'Saved to your mistri list.' : 'Saved list se hata diya.');
      break;
    }
    case 'open-select': state.view = 'select'; render(); break;
    case 'to-schedule':
      if (!pickedItems().length) { toast('Pehle koi kaam chunein.'); break; }
      state.view = 'schedule'; render(); break;
    case 'to-summary': state.view = 'summary'; render(); break;
    case 'book-now': createBooking(); break;
    case 'track-booking': state.view = 'bookings'; render(); break;
    case 'go-home': state.view = 'home'; render(); break;
    case 'booking-help':
      toast(b && b.status === 'completed' ? `Bill #${b.id}: ${money(b.total)} paid. Dhanyavaad!` : 'Help ke liye support se baat karein.');
      break;
    case 'support': toast('Support team ko aapki request bhej di gayi hai. (demo)'); break;
    case 'safety': toast('Aapka number hidden rehta hai. Payment kaam ke baad.'); break;
    case 'accept-booking':
      if (b && b.status === 'new') {
        const amt = Math.max(0, Number(b.quoteAmount ?? b.total) || 0);
        const mins = Math.max(10, Number(b.quoteMins ?? estimateMins(b)) || 30);
        b.total = amt; b.eta = mins; b.quoteAmount = amt; b.quoteMins = mins; b.status = 'accepted';
        if (b.msg) b.quote = { amount: amt, mins, msg: b.msg };
        render();
        toast(`Booking accept ho gayi! Customer quote: ${money(amt)} • ${mins} min.`);
      }
      break;
    case 'send-quote':
      if (b && b.status === 'new') {
        const amt = Math.max(0, Number(b.quoteAmount ?? b.total) || 0);
        const mins = Math.max(10, Number(b.quoteMins ?? estimateMins(b)) || 30);
        b.quote = { amount: amt, mins, msg: (b.msg || '').trim() };
        b.status = 'quoted'; render();
        toast('Quote customer ko bhej diya gaya. Approval ka intezaar hai.');
      }
      break;
    case 'withdraw-quote':
      if (b && b.status === 'quoted') { b.status = 'new'; render(); toast('Quote wapas le liya. Ab naya quote bhej sakte hain.'); }
      break;
    case 'approve-quote':
      if (b && b.status === 'quoted' && b.quote) {
        b.total = b.quote.amount; b.eta = b.quote.mins; b.quoteAmount = b.quote.amount; b.quoteMins = b.quote.mins;
        b.status = 'accepted'; render(); toast(`Quote approve ho gaya! Ab ${money(b.total)} • ${b.eta} min.`);
      }
      break;
    case 'decline-quote':
      if (b && b.status === 'quoted') { b.status = 'rejected'; render(); toast('Quote decline kar diya. Aap dusra mistri chun sakte hain.'); }
      break;
    case 'reject-booking':
      if (b && b.status === 'new') { b.status = 'rejected'; render(); toast('Booking reject kar di. Customer ko update mil gaya.'); }
      break;
    case 'start-job':
      if (b && b.status === 'accepted') { b.status = 'onway'; render(); toast('Mistri on the way! Customer ko live update mil gaya.'); }
      break;
    case 'complete-job':
      if (b && b.status === 'onway') { b.status = 'completed'; render(); toast(`Payment mila — ${money(b.total)} wallet me add hue.`); }
      break;
    case 'partner-earnings': state.partnerTab = 'earnings'; render(); break;
    case 'partner-open': state.partnerTab = 'home'; render(); break;
    case 'partner-call': toast('Secure call customer ko lag rahi hai… number hidden rahega.'); break;
    case 'partner-bell': toast(b && b.status === 'new' ? '1 nayi booking aapka intezaar kar rahi hai.' : 'Koi nayi notification nahi.'); break;
    case 'partner-menu': toast('Home, Bookings, Rates, Earnings aur Support — niche tabs se navigate karein.'); break;
    case 'simulate-booking': simulateBooking(); break;
    case 'save-rates': {
      const shop = b ? SHOPS[b.shopId] : (state.shopId && SHOPS[state.shopId] ? SHOPS[state.shopId] : SHOPS.rahul);
      savePartnerRates(shop); break;
    }
    case 'send-payment': toast('UPI payment link customer ko bhej diya gaya. (demo)'); break;
    case 'receipt': toast('Raseed (receipt) download ho gayi — PDF. (demo)'); break;
    case 'open-join': state.partnerTab = 'register'; render(); break;
    case 'join-back': state.partnerTab = 'support'; render(); break;
    case 'join-submit': submitJoin(); break;
    case 'admin-verify-partner': {
      const p = state.admin.partners.find(x => x.id === t.dataset.id);
      if (p) { p.verified = !p.verified; render(); toast(`${p.name} ${p.verified ? 'verify ho gaya' : 'unverify ho gaya'}.`); }
      break;
    }
    case 'admin-verify-customer': {
      const c = state.admin.customers.find(x => x.id === t.dataset.id);
      if (c) { c.verified = !c.verified; render(); toast(`${c.name} ka profile update ho gaya.`); }
      break;
    }
    case 'admin-resolve':
      if (state.admin.disputes[t.dataset.id]) { toast('Dispute pehle hi resolve ho chuka hai.'); }
      else { state.admin.disputes[t.dataset.id] = true; render(); toast(`${t.dataset.id} resolve ho gaya.`); }
      break;
    case 'admin-save-rules': render(); toast(`Rules save ho gaye — platform commission ${state.admin.commission}%.`); break;
    case 'admin-run-payout':
      if (state.admin.payoutProcessed) { toast('Payouts pehle hi process ho chuke hain.'); }
      else { state.admin.payoutProcessed = true; render(); toast(`Payout process ho gaya — ${money(getAdminStats().payoutTotal)} vendors ko bheja gaya.`); }
      break;
    case 'admin-export': toast(`${t.dataset.kind} download ho gayi. (demo)`); break;
  }
}

/* ---------- Auto demo recording helpers ---------- */
function showTap(x, y) {
  tapDot.style.left = x + 'px';
  tapDot.style.top = y + 'px';
  tapDot.classList.add('on');
  tapDot.classList.remove('ring');
  void tapDot.offsetWidth;
  tapDot.classList.add('ring');
}
function hideTap() { tapDot.classList.remove('on', 'ring'); }
async function waitFor(sel, timeout = 4000) {
  const t0 = performance.now();
  while (performance.now() - t0 < timeout) {
    const el = $(sel);
    if (el) return el;
    await wait(40);
  }
  throw new Error('Missing element: ' + sel);
}
async function tap(sel, token, opts = {}) {
  const before = opts.before ?? 420, after = opts.after ?? 520;
  const el = await waitFor(sel);
  if (token !== demoToken) throw new Error('abort');
  resetOuterScroll();
  centerInScroller(el);
  resetOuterScroll();
  await wait(280);
  if (token !== demoToken) throw new Error('abort');
  const r = el.getBoundingClientRect();
  showTap(r.left + r.width / 2, r.top + r.height / 2);
  await wait(before);
  if (token !== demoToken) throw new Error('abort');
  el.click();
  resetOuterScroll();
  hideTap();
  await wait(after);
}
async function typeSlowly(sel, text, token) {
  const el = await waitFor(sel);
  resetOuterScroll();
  centerInScroller(el);
  resetOuterScroll();
  await wait(240);
  el.focus();
  el.value = '';
  const r = el.getBoundingClientRect();
  showTap(r.left + Math.min(60, r.width / 2), r.top + r.height / 2);
  await wait(420);
  hideTap();
  for (const ch of text) {
    if (token !== demoToken) throw new Error('abort');
    el.value += ch;
    state.problem = el.value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await wait(38);
  }
  await wait(260);
}
function showOutro() {
  outro.classList.add('show');
  outro.setAttribute('aria-hidden', 'false');
}
function hideOutro() {
  outro.classList.remove('show');
  outro.setAttribute('aria-hidden', 'true');
}
function stopDemo() {
  demoToken++;
  state.demoRunning = false;
  resetOuterScroll();
  hideTap();
  hideOutro();
  render();
}

async function startDemo() {
  if (state.demoRunning) return;
  const token = ++demoToken;
  const demoStart = performance.now();
  resetOuterScroll();
  hideOutro();
  Object.assign(state, {
    role: 'customer', view: 'home', cat: 'Bike', range: 3, shopId: null, picked: {}, problem: '',
    date: '18', time: '9:00 AM', booking: null, fav: false, partnerTab: 'home', demoRunning: true,
    adminTab: 'overview', adminFilter: 'all', adminUsersTab: 'customers'
  });
  render();
  setStep(1);
  try {
    await wait(3000);
    if (token !== demoToken) return;
    await tap('[data-open-cat="Bike"]', token, { before: 450, after: 500 });
    setStep(2); await wait(2700);
    await tap('[data-open-shop="rahul"]', token, { before: 480, after: 550 });
    setStep(3); await wait(3200);
    await tap('[data-action="open-select"]', token, { before: 480, after: 600 });
    setStep(4); await wait(1700);
    await tap('[data-toggle-service="puncture"]', token, { before: 380, after: 520 });
    await tap('[data-toggle-service="fullservice"]', token, { before: 380, after: 520 });
    await wait(450);
    await typeSlowly('#problemInput', 'Puncture + full service', token);
    await wait(900);
    await tap('[data-action="to-schedule"]', token, { before: 480, after: 650 });
    setStep(5); await wait(1900);
    await tap('[data-pick-date="19"]', token, { before: 380, after: 460 });
    await tap('[data-pick-time="11:00 AM"]', token, { before: 380, after: 560 });
    await wait(650);
    await tap('[data-action="to-summary"]', token, { before: 420, after: 650 });
    setStep(6); await wait(2700);
    await tap('[data-action="book-now"]', token, { before: 460, after: 700 });
    await wait(2400);
    await tap('[data-action="track-booking"]', token, { before: 460, after: 700 });
    await wait(2000);
    await tap('#roleBtn', token, { before: 500, after: 650 });
    setStep(7); await wait(2900);
    await tap('[data-action="accept-booking"]', token, { before: 500, after: 650 });
    setStep(8); await wait(2000);
    await tap('[data-action="start-job"]', token, { before: 450, after: 600 });
    await wait(1400);
    await tap('[data-action="complete-job"]', token, { before: 450, after: 600 });
    await wait(2400);
    await tap('[data-action="partner-earnings"]', token, { before: 450, after: 600 });
    await wait(2000);
    await tap('#adminBtn', token, { before: 500, after: 650 });
    setStep(9); await wait(3200);
    await tap('[data-admin-tab="bookings"]', token, { before: 420, after: 600 });
    await wait(2200);
    await tap('[data-admin-tab="pricing"]', token, { before: 420, after: 600 });
    await wait(2400);
    if (token !== demoToken) return;
    setStep(10);
    window.__lastDemoMs = Math.round(performance.now() - demoStart);
    state.demoRunning = false;
    updateChrome();
    hideTap();
    showOutro();
  } catch (err) {
    if (err && err.message !== 'abort') console.error('Demo stopped:', err);
    if (token === demoToken) {
      state.demoRunning = false;
      updateChrome();
      hideTap();
      hideOutro();
      render();
    }
  }
}

/* ---------- Init ---------- */
function init() {
  appEl = $('#app');
  autoBtn = $('#autoBtn'); roleBtn = $('#roleBtn'); adminBtn = $('#adminBtn'); adminStage = $('#adminStage');
  stepCount = $('#stepCount'); stepTitle = $('#stepTitle'); stepText = $('#stepText'); stepBar = $('#stepBar');
  outro = $('#outro'); tapDot = $('#tapDot');
  $$('.feat-ic').forEach(el => { el.innerHTML = ic(el.dataset.ic); });
  appEl.addEventListener('click', handleAppClick);
  appEl.addEventListener('input', handleAppInput);
  appEl.addEventListener('change', handleFieldChange);
  adminStage.addEventListener('click', handleAppClick);
  adminStage.addEventListener('input', handleAppInput);
  adminStage.addEventListener('change', handleFieldChange);
  autoBtn.addEventListener('click', () => { if (state.demoRunning) stopDemo(); else startDemo(); });
  roleBtn.addEventListener('click', toggleRole);
  adminBtn.addEventListener('click', toggleAdmin);
  $('#outroReplay').addEventListener('click', () => { hideOutro(); startDemo(); });
  $('#outroClose').addEventListener('click', () => {
    hideOutro();
    state.demoRunning = false;
    state.role = 'customer';
    state.view = state.booking ? 'bookings' : 'home';
    render();
  });
  window.addEventListener('resize', fitStage);
  fitStage();
  render();
}
window.__AM = { state, startDemo, stopDemo, render, toggleRole, toggleAdmin, getAdminStats };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
