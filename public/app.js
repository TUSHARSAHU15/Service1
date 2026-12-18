/* ============ Apna Mistri — connected front-end (core: auth, customer, vendor) ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ic = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const initials = name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const HIN_DOW = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const UNIT_LABEL = { job: '/kaam', acre: '/acre', hour: '/ghanta' };
const TONE = { bike: 'orange', electrician: 'green', plumber: 'blue', washing: 'orange', krishi: 'darkgreen' };

function ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function addDays(base, n) { const d = new Date(base); d.setDate(d.getDate() + n); return d; }
function parseYmd(s) { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }
function fmtDate(s) {
  if (!s) return '';
  const d = s instanceof Date ? s : (/^\d{4}-\d{2}-\d{2}$/.test(s) ? parseYmd(s) : new Date(s));
  if (isNaN(d.getTime())) return String(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
function fmtDateShort(s) {
  if (!s) return '';
  const d = s instanceof Date ? s : (/^\d{4}-\d{2}-\d{2}$/.test(s) ? parseYmd(s) : new Date(s));
  if (isNaN(d.getTime())) return String(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function relTime(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'abhi';
  if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))} min pehle`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ghante pehle`;
  if (diff < 172800) return 'kal';
  return fmtDateShort(iso);
}
function isRecent(iso, mins = 20) { return Date.now() - new Date(iso).getTime() < mins * 60 * 1000; }
const firstName = n => String(n || '').trim().split(/\s+/)[0] || 'Dost';

const STATUS = {
  new: { label: 'Confirmed', cls: 'new', tl: ['done', '', '', ''], note: 'Dukaan Wala ke jawab ka intezaar hai' },
  quoted: { label: 'Naya Quote', cls: 'new', tl: ['done', 'current', '', ''], note: 'Dukaan Wala ne naya quote bheja hai' },
  accepted: { label: 'Mistri Accepted', cls: 'accepted', tl: ['done', 'done', 'current', ''], note: 'Mistri booking accept kar chuka hai' },
  on_the_way: { label: 'On the Way', cls: 'inprogress', tl: ['done', 'done', 'current', ''], note: 'Mistri aapke raaste me hai' },
  payment_pending: { label: 'Payment Baki', cls: 'inprogress', tl: ['done', 'done', 'done', 'current'], note: 'Kaam poora! Ab payment karein' },
  completed: { label: 'Completed', cls: 'completed', tl: ['done', 'done', 'done', 'done'], note: 'Kaam poora • Payment ho gaya' },
  rejected: { label: 'Rejected', cls: 'new', tl: ['done', '', '', ''], note: 'Dukaan Wala ne booking reject kar di hai' },
  cancelled: { label: 'Cancelled', cls: 'new', tl: ['', '', '', ''], note: 'Booking cancel ho gayi' }
};

const state = {
  user: null, meta: null, busy: false, navDir: null, adminIntro: false,
  authMode: 'login', authError: '', loginPhone: '', loginPass: '',
  reg: { name: '', phone: '', password: '', area: 'Chichola', shop_name: '', category: 'bike' },
  view: 'home', category: null, range: 5, vendors: [], listLoading: false, shop: null, picked: {}, problem: '',
  date: null, time: null, myBookings: [], bookingsLoading: false, booking: null,
  areaPick: false, reviewFor: null, reviewRating: 0, reviewText: '', disputeFor: null, disputeText: '', disputeDone: {},
  searchQ: '', searchResults: null,
  vtab: 'home', vendor: null, vendorStats: null, vendorBookings: [], rates: [], earnings: null,
  activeBookingId: null, calcMins: 90, calcServiceId: null,
  atab: 'overview', adminDash: null, adminUsers: { customers: [], vendors: [] }, aUsersTab: 'customers', aUserQ: '',
  adminBookings: [], adminDisputes: [], aFilter: 'all', aBookingQ: '', adminSettings: null, adminServices: [], aSvcQ: '',
  adminPayouts: null, adminReports: null
};

let appEl, authView, showcase, toastTimer = null, searchTimer = null;

/* ---------- API ---------- */
async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch { /* non-json */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || 'Kuch galat hua. Dobara koshish karein.');
    err.status = res.status;
    if (res.status === 401 && state.user) {
      err.handled = true;
      resetSession();
      state.authError = 'Session khatam ho gaya. Dobara login karein.';
      render();
    }
    throw err;
  }
  return data;
}

function toast(msg) {
  if (!msg) return;
  const isAdmin = state.user && state.user.role === 'admin';
  const el = isAdmin ? $('#toastAdmin') : $('#toast');
  const other = isAdmin ? $('#toast') : $('#toastAdmin');
  if (other) other.classList.remove('show');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  const mine = el;
  toastTimer = setTimeout(() => mine.classList.remove('show'), 3000);
}

function resetSession() {
  state.user = null; state.busy = false; state.authError = ''; state.navDir = null; state.adminIntro = false;
  state.view = 'home'; state.category = null; state.vendors = []; state.shop = null; state.picked = {}; state.problem = '';
  state.myBookings = []; state.booking = null; state.areaPick = false; state.reviewFor = null; state.reviewText = ''; state.disputeFor = null; state.disputeDone = {};
  state.searchQ = ''; state.searchResults = null; state.vtab = 'home'; state.vendor = null; state.vendorStats = null; state.vendorBookings = []; state.rates = []; state.earnings = null; state.activeBookingId = null;
  state.atab = 'overview'; state.adminDash = null; state.adminUsers = { customers: [], vendors: [] }; state.adminBookings = []; state.adminDisputes = []; state.adminSettings = null; state.adminServices = []; state.adminPayouts = null; state.adminReports = null; state.aUserQ = ''; state.aBookingQ = ''; state.aSvcQ = ''; state.aFilter = 'all';
  searchTimer = null;
}

/* ============ AUTH ============ */
function authCardHtml() {
  const isReg = state.authMode === 'register';
  const r = state.reg;
  const err = state.authError ? `<div class="auth-error">${ic('help')}<span>${esc(state.authError)}</span></div>` : '';
  const seg = `<div class="auth-seg"><button type="button" class="${!isReg ? 'active' : ''}" data-auth-mode="login">Login</button><button type="button" class="${isReg ? 'active' : ''}" data-auth-mode="register">Naya Account</button></div>`;
  let form = '';
  if (!isReg) {
    form = `${err}
      <form id="loginForm" autocomplete="off">
        <label class="field"><span>Mobile Number</span><div class="field-box phone"><b>+91</b>${ic('phone')}<input id="loginPhone" type="tel" maxlength="10" inputmode="numeric" placeholder="10 digit mobile number" value="${esc(state.loginPhone)}" data-auth-field="loginPhone"></div></label>
        <label class="field"><span>Password</span><div class="field-box">${ic('lock')}<input id="loginPass" type="password" maxlength="60" placeholder="Apna password" value="${esc(state.loginPass)}" data-auth-field="loginPass"></div></label>
        <button class="auth-submit green" type="submit">${ic('arrow-right')} Login Karein</button>
      </form>
      <div class="demo-box"><b>Demo accounts — ek click me login</b>
        <div class="demo-grid">
          <button class="demo-btn" type="button" data-demo-login data-phone="9000000002" data-pass="demo123"><span class="avatar orange">RS</span><div><b>Customer</b><small>Rumlal Shori</small></div></button>
          <button class="demo-btn" type="button" data-demo-login data-phone="9000000003" data-pass="demo123"><span class="avatar green">RB</span><div><b>Dukaan Wala</b><small>Rahul Bike Repair</small></div></button>
          <button class="demo-btn" type="button" data-demo-login data-phone="9000000005" data-pass="demo123"><span class="avatar green">RK</span><div><b>Krishi Malik</b><small>Tractor Malik Ramesh</small></div></button>
          <button class="demo-btn" type="button" data-demo-login data-phone="9000000001" data-pass="admin123"><span class="avatar blue">AD</span><div><b>Admin Panel</b><small>Apna Mistri Admin</small></div></button>
        </div>
        <p class="auth-hint">Vendor demo accounts ka password demo123 hai. Admin ka admin123.</p>
      </div>`;
  } else {
    const isVendor = state.regRole === 'vendor' || r.category && state.regRole === 'vendor';
    const role = state.regRole || 'customer';
    const catOpts = (state.meta ? state.meta.categories : []).map(c => `<option value="${c.key}" ${r.category === c.key ? 'selected' : ''}>${esc(c.name)} (${esc(c.hi)})</option>`).join('');
    const areaOpts = (state.meta ? state.meta.areas : ['Chichola']).map(a => `<option ${r.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('');
    form = `${err}
      <form id="registerForm" autocomplete="off">
        <div class="role-toggle">
          <button type="button" class="${role === 'customer' ? 'active' : ''}" data-reg-role="customer"><span class="rt-ic">${ic('user')}</span><div><b>Customer</b><small>Seva book karne ke liye</small></div></button>
          <button type="button" class="${role === 'vendor' ? 'active' : ''}" data-reg-role="vendor"><span class="rt-ic">${ic('store')}</span><div><b>Dukaan Wala</b><small>Kaam bechne ke liye</small></div></button>
        </div>
        <div class="field-row">
          <label class="field"><span>${role === 'vendor' ? 'Aapka Naam' : 'Naam'}</span><div class="field-box">${ic('user')}<input type="text" maxlength="50" placeholder="Jaise: Rajesh Kumar" value="${esc(r.name)}" data-reg-field="name"></div></label>
          <label class="field"><span>Mobile Number</span><div class="field-box phone"><b>+91</b><input type="tel" maxlength="10" inputmode="numeric" placeholder="10 digit number" value="${esc(r.phone)}" data-reg-field="phone"></div></label>
        </div>
        ${role === 'vendor' ? `<label class="field"><span>Dukaan ka Naam</span><div class="field-box">${ic('store')}<input type="text" maxlength="60" placeholder="Jaise: Mishra Electrical Works" value="${esc(r.shop_name)}" data-reg-field="shop_name"></div></label>
        <div class="field-row">
          <label class="field"><span>Kaam / Service</span><div class="field-box">${ic('wrench')}<select data-reg-field="category">${catOpts}</select></div></label>
          <label class="field"><span>Area</span><div class="field-box">${ic('pin')}<select data-reg-field="area">${areaOpts}</select></div></label>
        </div>` : `<label class="field"><span>Apna Area</span><div class="field-box">${ic('pin')}<select data-reg-field="area">${areaOpts}</select></div></label>`}
        <label class="field"><span>Password <small>kam se kam 6 characters</small></span><div class="field-box">${ic('lock')}<input type="password" maxlength="60" placeholder="Password banayein" value="${esc(r.password)}" data-reg-field="password"></div></label>
        <button class="auth-submit" type="submit">${role === 'vendor' ? ic('store') + ' Dukaan Register Karein' : ic('arrow-right') + ' Account Banayein'}</button>
      </form>
      ${role === 'vendor' ? `<div class="auth-note">${ic('shield')} <span>Register ke baad Admin aapki dukaan verify karega. Verification ke baad hi customer ko aapki dukaan dikhegi. Tab tak aap rates set kar sakte hain.</span></div>` : `<div class="auth-note">${ic('shield')} <span>Account bante hi aap apne area ke verified mistri book kar sakte hain. Aapka number mistri ko nahi dikhega.</span></div>`}
      <p class="auth-hint">Pehle se account hai? Upar “Login” par click karein.</p>`;
  }
  return `<div class="auth-card">
    <div class="auth-hero">
      <div class="ah-brand"><div class="brand-mark"><span class="bm-o">A</span><span class="bm-g">M</span></div><b>Apna Mistri</b><span class="tagline">BHILAI • CG</span></div>
      <h1>Ghar ke paas,<br><span>bharose ka kaam.</span></h1>
      <p>Ek platform, teen apps — Customer, Dukaan Wala aur Admin. Verified local mistri, saaf rate aur secure booking.</p>
      <div class="ah-points">
        <div class="ah-point"><i>${ic('shield')}</i><span>Verified mistri aur hidden number call</span></div>
        <div class="ah-point"><i>${ic('wrench')}</i><span>Saaf rate pehle se, quote approval ke saath</span></div>
        <div class="ah-point"><i>${ic('wallet')}</i><span>Payment kaam ke baad, vendor payout ka poora hisaab</span></div>
      </div>
      <div class="ah-apps">
        <div class="ah-app"><b>Customer App</b><small>Book karein, track karein, pay karein</small></div>
        <div class="ah-app"><b>Dukaan Wala App</b><small>Booking, quote, rates, earnings</small></div>
        <div class="ah-app"><b>Admin Panel</b><small>Users, pricing, payouts, reports</small></div>
      </div>
      <div class="ah-foot"><span>Bhilai • Chhattisgarh</span><span>Apna Mistri v1.0</span></div>
    </div>
    <div class="auth-panel">
      <div class="auth-head"><h2>${isReg ? 'Naya account banayein' : 'Wapas swagat hai!'}</h2><p>${isReg ? 'Customer ya Dukaan Wala — 1 minute me account taiyaar.' : 'Mobile number aur password se apne app me login karein.'}</p></div>
      ${seg}${form}
    </div>
  </div>`;
}
function renderAuth() {
  showcase.classList.add('auth-mode');
  showcase.classList.remove('admin-mode');
  authView.innerHTML = authCardHtml();
}

async function doLogin(phone, password) {
  const clean = String(phone || '').replace(/\D/g, '');
  if (clean.length !== 10) { state.authError = 'Sahi 10 digit mobile number likhein.'; renderAuth(); return; }
  if (!password) { state.authError = 'Password likhein.'; renderAuth(); return; }
  state.authError = '';
  try {
    const data = await api('/auth/login', { method: 'POST', body: { phone: clean, password } });
    state.loginPhone = ''; state.loginPass = '';
    await enterApp(data.user);
  } catch (err) {
    state.authError = err.message;
    renderAuth();
  }
}

async function doRegister() {
  const r = state.reg;
  const clean = String(r.phone || '').replace(/\D/g, '');
  if (String(r.name || '').trim().length < 2) { state.authError = 'Apna naam likhein.'; renderAuth(); return; }
  if (clean.length !== 10) { state.authError = 'Sahi 10 digit mobile number likhein.'; renderAuth(); return; }
  if (String(r.password || '').length < 6) { state.authError = 'Password kam se kam 6 characters ka ho.'; renderAuth(); return; }
  const role = state.regRole || 'customer';
  if (role === 'vendor' && String(r.shop_name || '').trim().length < 2) { state.authError = 'Dukaan ka naam likhein.'; renderAuth(); return; }
  state.authError = '';
  try {
    const body = { role, name: String(r.name).trim(), phone: clean, password: r.password, area: r.area };
    if (role === 'vendor') { body.shop_name = String(r.shop_name).trim(); body.category = r.category; }
    const data = await api('/auth/register', { method: 'POST', body });
    state.reg = { name: '', phone: '', password: '', area: 'Chichola', shop_name: '', category: 'bike' };
    await enterApp(data.user);
    if (role === 'vendor') toast('Dukaan register ho gayi! Admin verification ka intezaar hai.');
    else toast('Account ban gaya! Ab apna kaam book karein.');
  } catch (err) {
    state.authError = err.message;
    renderAuth();
  }
}

async function logout() {
  try { await api('/auth/logout', { method: 'POST', body: {} }); } catch { /* ignore */ }
  resetSession();
  state.authMode = 'login';
  render();
}

/* ============ BOOT / ROLE ENTRY ============ */
async function enterApp(user) {
  resetSession();
  state.user = user;
  try { state.meta = await api('/meta'); } catch { state.meta = { categories: [], areas: ['Chichola'], time_slots: ['9:00 AM', '11:00 AM', '2:00 PM'] }; }
  const role = user.role;
  if (role === 'admin') {
    showcase.classList.remove('auth-mode');
    showcase.classList.add('admin-mode');
    render();
    await loadAdmin();
    state.adminIntro = true;
    render();
  } else if (role === 'vendor') {
    showcase.classList.remove('auth-mode', 'admin-mode');
    await loadVendor();
    autoPickBooking();
    state.navDir = 'up';
    render();
  } else {
    showcase.classList.remove('auth-mode', 'admin-mode');
    state.date = ymd(addDays(new Date(), 1));
    state.time = (state.meta.time_slots || [])[1] || '11:00 AM';
    state.navDir = 'up';
    render();
  }
}

async function boot() {
  appEl = $('#app'); authView = $('#authView'); showcase = $('#showcase');
  attachEvents();
  try { state.meta = await api('/meta'); } catch { state.meta = null; }
  try {
    const me = await api('/auth/me');
    if (me.user) await enterApp(me.user);
    else render();
  } catch (err) {
    state.authError = err.message || 'Server se connection nahi hua.';
    render();
  }
}

/* ============ CUSTOMER APP ============ */
function statusBar() {
  return `<div class="island"></div><div class="statusbar"><span>9:41</span><div class="status-right"><span class="sig"><i></i><i></i><i></i><i></i></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9c6-5.5 14-5.5 20 0M5.5 12.5c4-3.6 9-3.6 13 0M9 16c2-1.8 4-1.8 6 0"/><circle cx="12" cy="19" r=".9" fill="currentColor" stroke="none"/></svg><span class="batt"><i></i></span></div></div>`;
}
function navCustomer(active) {
  const item = (id, icon, label) => `<button class="nav-item ${active === id ? 'active' : ''}" data-nav="${id}" type="button">${ic(icon)}<span>${label}</span></button>`;
  return `<div class="bottom-nav">${item('home', 'home', 'Home')}${item('bookings', 'calendar', 'Bookings')}${item('help', 'help', 'Help')}</div>`;
}
function catOf(key) { return (state.meta.categories || []).find(c => c.key === key) || { key, name: key, hi: '', icon: 'wrench' }; }
function catTone(key) { return TONE[key] || 'orange'; }
function etaFor(itemCount, category) { if (category === 'krishi') return 90; return itemCount <= 1 ? 30 : itemCount === 2 ? 45 : 60; }
function pickedItems() { const s = state.shop; return s ? s.services.filter(x => state.picked[x.id]) : []; }

function viewHome() {
  const cats = state.meta.categories || [];
  const main = cats.filter(c => c.key !== 'krishi');
  const krishi = cats.find(c => c.key === 'krishi');
  const svc = c => `<button class="svc-card ${c.key}" data-open-cat="${c.key}" type="button"><span class="svc-ico">${ic(c.icon)}</span><strong>${esc(c.name)}</strong><small>${esc(c.hi)}</small><span class="svc-cta">${ic('phone')} CALL</span></button>`;
  return `<div class="view-scroll enter">
    <div class="home-hero">
      <div class="home-top">
        <button class="loc loc-btn" data-action="pick-area-open" type="button"><span class="loc-icon">${ic('pin')}</span><div><strong>${esc(state.user.area)}</strong><small>${esc(state.meta.city || 'Bhilai • Chhattisgarh')} • badalne ke liye tap karein</small></div></button>
        <div class="seva-badge"><b>${state.range} KM</b>Tak Seva</div>
      </div>
      <div class="logo-word">APNA <span>MISTRI</span></div>
      <button class="searchbar" data-action="open-search" type="button">${ic('search')} Mistri ya kaam dhoondein…</button>
      <div class="promo-banner"><span class="promo-ico">${ic('truck')}</span><div><strong>Verified local mistri, aapke area me</strong><small>Rate pehle se saaf • Number hidden • Payment kaam ke baad</small></div></div>
      <div class="sec-head"><h2>हमारी सेवाएं</h2><span>${cats.length} services</span></div>
      <div class="services-grid">${main.map(svc).join('')}</div>
      ${krishi ? `<button class="krishi-row" data-open-cat="${krishi.key}" type="button"><span class="svc-ico">${ic(krishi.icon)}</span><span class="txt"><strong>${esc(krishi.name)}</strong><small>${esc(krishi.hi)} • Tractor, Harvester — seedhe malik se</small></span><span class="svc-cta">${ic('phone')} CALL</span></button>` : ''}
    </div>
  </div>${navCustomer('home')}`;
}

function shopCardHtml(v) {
  const first = (v.services || []).filter(s => s.price > 0).sort((a, b) => a.price - b.price)[0];
  const tag = first ? `${first.name} ${money(first.price)}${first.unit === 'acre' ? '/acre' : first.unit === 'hour' ? '/ghanta' : ''} se` : 'Rate dukaan par dekhein';
  return `<div class="shop-card" data-open-shop="${v.id}" role="button" tabindex="0">
    <div class="shop-ico tone-${catTone(v.category)}">${ic(v.category_icon || catOf(v.category).icon)}</div>
    <div class="shop-info">
      <div class="shop-top"><strong>${esc(v.shop_name)}</strong>${v.open ? '<span class="open-pill">Open</span>' : ''}</div>
      <div class="shop-meta">${v.distance_km} KM door • ${esc(v.category_name || catOf(v.category).name)}</div>
      <div class="shop-rating">${ic('star', 'fill')}<b>${v.rating_count ? v.rating : 'New'}</b>${v.rating_count ? ` · ${v.rating_count} reviews` : ' · pehli booking karein'}</div>
      <span class="tag">#${esc(tag)}</span>
    </div>
    <button class="call-btn" data-action="secure-call" data-name="${esc(v.shop_name)}" type="button">${ic('phone')} CALL</button>
  </div>`;
}

function searchResultsHtml() {
  if (state.searchResults === null) return `<div class="empty-block"><div class="big-ic">${ic('search')}</div><h3>Kya dhoondh rahe hain?</h3><p>Dukaan ka naam ya kaam likhein — jaise “Rahul” ya “Puncture”. Aapke 10 KM ke andar ke verified mistri dikhenge.</p></div>`;
  if (!state.searchResults.length) return `<div class="empty-block"><div class="big-ic">${ic('pin')}</div><h3>Koi mistri nahi mila</h3><p>Dusra naam ya kaam try karein. Ya home se category chunein.</p></div>`;
  return `<p class="search-meta">${state.searchResults.length} verified mistri mile</p>${state.searchResults.map(shopCardHtml).join('')}`;
}
function viewSearch() {
  return `<div class="subhead"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div><h2>Mistri Dhoondein</h2><small>${esc(state.user.area)} • 10 KM ke andar</small></div></div>
  <div class="view-scroll enter"><div class="search-view-wrap">
    <div class="search-field">${ic('search')}<input id="searchInput" type="text" maxlength="40" placeholder="Dukaan ya kaam ka naam…" value="${esc(state.searchQ)}" autocomplete="off"></div>
    <div id="searchResults">${searchResultsHtml()}</div>
  </div></div>${navCustomer('home')}`;
}

function viewList() {
  const cat = catOf(state.category);
  const rangePills = [3, 5, 10].map(r => `<button class="range-pill ${state.range === r ? 'active' : ''}" data-range="${r}" type="button">${r} KM</button>`).join('');
  const cards = state.listLoading
    ? `<div class="empty-block"><div class="big-ic">${ic('search')}</div><h3>Mistri dhoondh rahe hain…</h3><p>${esc(cat.label || cat.name)} aapke area me dekhe ja rahe hain.</p></div>`
    : state.vendors.length
      ? state.vendors.map(shopCardHtml).join('')
      : `<div class="empty-block"><div class="big-ic">${ic('pin')}</div><h3>Is range me koi ${esc(cat.label || cat.name)} nahi</h3><p>Range badhakar dobara dekhein. Ya apna area badlein.</p></div>`;
  return `<div class="subhead"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div><h2>${esc(cat.name)} - ${esc(cat.hi)}</h2><small>Verified local mistri aapke paas</small></div></div>
  <div class="view-scroll enter"><div class="list-wrap">
    <div class="loc-chip">${ic('pin')} ${esc(state.user.area)}</div>
    <div class="range-pills">${rangePills}</div>
    ${state.category === 'krishi' ? `<div class="krishi-banner"><span class="kb-ic">${ic('leaf')}</span><div><strong>Krishi — Kisan Sidha Malik Se Judega</strong><small>Seedhe kisan se malik ko jodein • bina kisi bicholiye ke</small><span class="kb-pill">${ic('shield')} Direct Connection • No Middleman</span></div></div>` : ''}
    <div class="list-title"><h2><b>${state.range} KM</b> ke bhitar ${esc(cat.label || cat.name)}</h2><span>${state.listLoading ? '…' : state.vendors.length + ' available'} ›</span></div>
    ${cards}
    <div class="info-strip">${ic('shield')} Sirf verified aur open dukanein dikh rahi hain. Number hidden rehta hai — CALL button secure call lagata hai.</div>
  </div></div>${navCustomer('home')}`;
}

function serviceIcon(catKey, idx) {
  if (catKey === 'bike') return ['wrench', 'bike', 'bolt', 'wrench', 'shield'][idx % 5];
  if (catKey === 'krishi') return ['tractor', 'leaf', 'tractor', 'wrench'][idx % 4];
  return [catOf(catKey).icon, 'wrench', 'check', 'shield'][idx % 4];
}
function priceHtml(s) {
  const suffix = s.unit === 'acre' ? ' / acre' : s.unit === 'hour' ? ' / ghanta' : '';
  if (Number(s.price) === 0) return '<span class="free">Free</span>';
  return `${money(s.price)}${suffix ? `<small>${suffix}</small>` : ''}`;
}
function reviewStars(n) { const r = Math.max(0, Math.min(5, Math.round(n || 0))); return '★'.repeat(r) + '☆'.repeat(5 - r); }

function viewDetail() {
  const shop = state.shop;
  if (!shop) return viewList();
  const tone = catTone(shop.category);
  const hero = shop.image
    ? `<img src="${shop.image}" alt="${esc(shop.shop_name)}" onerror="this.style.display='none'">`
    : `<div style="width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(140deg,#e7f1e2,#f8ecdd);color:${tone === 'green' || tone === 'darkgreen' ? '#2f8f46' : '#e9781b'};font-size:64px">${ic(shop.category_icon || catOf(shop.category).icon)}</div>`;
  const rates = (shop.services || []).map((s, i) => `<div class="rate-row"><span class="rate-ico">${ic(serviceIcon(shop.category, i))}</span><span class="rate-name">${esc(s.name)}<small>${esc(s.name_hi || '')}</small></span><span class="rate-price ${Number(s.price) === 0 ? 'free' : ''}">${priceHtml(s)}</span></div>`).join('');
  const reviews = (shop.reviews || []).length
    ? shop.reviews.map(r => `<div class="review-card"><span class="avatar plain">${initials(r.customer_name)}</span><div class="review-main"><div class="review-top"><b>${esc(r.customer_name)}</b><small>${relTime(r.created_at)}</small></div><div class="review-stars">${reviewStars(r.rating)}</div><p class="review-text">${esc(r.comment || 'Achha anubhav raha.')}</p></div></div>`).join('')
    : `<div class="empty-block" style="padding:16px 12px"><p>Abhi koi review nahi. Pehli booking karein aur apna anubhav likhein.</p></div>`;
  const flag = shop.category === 'krishi' ? 'Direct malik • No middleman' : shop.verified ? 'Verified Partner • Apna Mistri' : 'Naya partner';
  return `<div class="view-scroll enter">
    <div class="hero">${hero}<button class="round-btn" data-action="back" type="button" aria-label="Back">${ic('arrow-left')}</button><span class="hero-flag">${flag}</span></div>
    <div class="detail-body">
      <div class="detail-title"><h1>${esc(shop.shop_name)}</h1><span class="open-pill">Open Now</span></div>
      <div class="detail-meta"><span class="star">★</span><b>${shop.rating_count ? shop.rating : 'New'}</b><span>(${shop.rating_count} reviews)</span><span class="sep"></span><span>${ic('pin')} ${shop.distance_km} KM · ${esc(shop.area)}</span></div>
      ${shop.about ? `<p class="lede" style="font-size:11px;margin:0 0 10px;line-height:1.5">${esc(shop.about)}</p>` : ''}
      <div class="sec-head"><h2>सर्विस और कीमतें</h2><span>${(shop.services || []).length} services</span></div>
      <div class="rate-list">${rates}</div>
      <div class="cta-pair">
        <button class="cta-call" data-action="secure-call" data-name="${esc(shop.shop_name)}" type="button">${ic('phone')} कॉल करें - CALL</button>
        <button class="cta-wa" data-action="whatsapp" data-name="${esc(shop.shop_name)}" type="button">${ic('whatsapp')} व्हाट्सएप</button>
      </div>
      <div class="review-head"><h2>ग्राहक समीक्षा</h2><span>${shop.rating_count ? shop.rating + ' · ' + shop.rating_count + ' reviews' : 'Nayi dukaan'}</span></div>
      ${reviews}
    </div>
  </div>
  <div class="sticky-foot"><button class="btn-green w100" data-action="to-select" type="button">${ic('wrench')} Kaam Chunein / Mistri Ko Bulao</button></div>`;
}

function viewSelect() {
  const shop = state.shop; if (!shop) return viewHome();
  const items = pickedItems(); const total = items.reduce((s, x) => s + Number(x.price), 0);
  const rows = (shop.services || []).map(s => `<button class="select-row ${state.picked[s.id] ? 'selected' : ''}" data-toggle-service="${s.id}" type="button" aria-pressed="${!!state.picked[s.id]}"><span class="checkbox">${ic('check')}</span><span class="sel-name">${esc(s.name)}<small>${esc(s.name_hi || '')}${s.unit === 'acre' ? ' • per acre' : ''}</small></span><span class="sel-price ${Number(s.price) === 0 ? 'free' : ''}">${priceHtml(s)}</span></button>`).join('');
  const names = items.length ? items.map(s => s.name).join(' + ') : 'Koi kaam chuna nahi';
  return `<div class="subhead grad"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div class="brand-inline">${ic('wrench')} Apna Mistri</div><span class="sub-right">${ic('shield')}</span></div>
  <div class="view-scroll enter"><div class="select-wrap">
    <h1>Kaam Chunein</h1><p class="sub">${esc(shop.shop_name)} • ${shop.distance_km} KM door</p>
    <div class="select-list">${rows}</div>
    <div class="total-box">
      <div class="total-top"><span>Total</span><strong>${money(total)}</strong></div>
      <div class="total-sub">(${esc(names)})</div>
      <div class="problem-field">${ic('edit')}<input id="problemInput" type="text" maxlength="200" placeholder="Apni problem likhein (optional)" value="${esc(state.problem)}" autocomplete="off"></div>
    </div>
  </div></div>
  <div class="sticky-foot"><button class="btn-green w100" data-action="to-schedule" type="button">${ic('calendar')} Aage Badein — Samay Chunein</button></div>`;
}

function dateChips() {
  const today = new Date();
  return [0, 1, 2].map(i => {
    const d = addDays(today, i); const v = ymd(d);
    return `<button class="date-card ${state.date === v ? 'active' : ''}" data-pick-date="${v}" type="button"><span class="dow">${HIN_DOW[d.getDay()]}</span><b>${d.getDate()}</b><small>${i === 0 ? 'आज' : i === 1 ? 'कल' : 'परसों'}</small></button>`;
  }).join('');
}
function viewSchedule() {
  const slots = (state.meta && state.meta.time_slots) || ['9:00 AM', '11:00 AM', '2:00 PM', '4:00 PM', '6:00 PM'];
  const times = slots.map(t => `<button class="time-chip ${state.time === t ? 'active' : ''}" data-pick-time="${t}" type="button">${t}</button>`).join('');
  return `<div class="subhead grad"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div class="brand-inline">${ic('wrench')} Apna Mistri</div><span class="sub-right">${ic('calendar')}</span></div>
  <div class="view-scroll enter"><div class="schedule-wrap">
    <h1>Kaam Kab Karana Hai?</h1><p class="sub">Apni suvidha ke anusar tarikh aur samay chunein</p>
    <div class="month-row">${ic('chev')} ${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()} ${ic('chev')}</div>
    <div class="date-row">${dateChips()}</div>
    <div class="sec-head"><h2>समय चुनें</h2><span>${slots.length} slots</span></div>
    <div class="time-grid">${times}</div>
    <div class="pick-summary">${ic('clock')}<span>Aapne chuna: <b>${fmtDate(state.date)} • ${state.time}</b><br>Mistri isi samay par pahunchega.</span></div>
  </div></div>
  <div class="sticky-foot"><button class="btn-green w100" data-action="to-summary" type="button">Aage Badein ${ic('arrow-right')}</button></div>`;
}

function viewSummary() {
  const shop = state.shop; if (!shop) return viewHome();
  const items = pickedItems(); if (!items.length) { state.view = 'select'; return viewSelect(); }
  const subtotal = items.reduce((s, x) => s + Number(x.price), 0);
  const fee = Number((state.meta && state.meta.platform_fee) || 0);
  const total = subtotal + fee;
  const eta = etaFor(items.length, shop.category);
  const itemRows = items.map(s => `<div class="sum-item"><span>${esc(s.name)}${s.unit === 'acre' ? ' <small>1 acre</small>' : ''}${Number(s.price) === 0 ? ' <small>Free</small>' : ''}</span><b>${Number(s.price) === 0 ? '₹0' : money(s.price)}</b></div>`).join('');
  return `<div class="subhead grad"><button class="icon-btn" data-action="back" type="button">${ic('arrow-left')}</button><div class="brand-inline">बुकिंग विवरण</div><span class="sub-right">${ic('shield')}</span></div>
  <div class="view-scroll enter"><div class="summary-wrap">
    <div class="sum-card">
      <div class="sum-shop"><span class="shop-ico tone-${catTone(shop.category)}">${ic(shop.category_icon || catOf(shop.category).icon)}</span><div><strong>${esc(shop.shop_name)}</strong><small>${ic('star', 'fill')} ${shop.rating_count ? shop.rating : 'New'} · ${shop.distance_km} km door · ${esc(shop.area)}</small></div></div>
      <div class="green-block">
        <h3>सेवा विवरण</h3>${itemRows}
        <div class="sum-eta">${ic('clock')} Anumaanit samay: <b>${eta} minute</b> <span>Price & Time Quote</span></div>
        <div class="datetime-row"><span>${ic('calendar')} ${fmtDate(state.date)}</span><span>${ic('clock')} ${state.time}</span></div>
      </div>
      <div class="bill-block">
        <h3>बिल विवरण</h3>
        <div class="bill-row"><span>Service charge</span><b>${money(subtotal)}</b></div>
        <div class="bill-row"><span>Platform fee ${fee === 0 ? '<em>LAUNCH OFFER</em>' : ''}</span><b>${money(fee)}</b></div>
        <div class="bill-total"><span>Total payable</span><strong>${money(total)}</strong></div>
      </div>
    </div>
    ${state.problem.trim() ? `<div class="info-strip">${ic('edit')} Aapki problem: “${esc(state.problem.trim())}”</div>` : ''}
    <div class="info-strip">${ic('help')} Dukaan Wala chaahe to kaam se pehle naya quote (price + samay) bhej sakta hai. Aap approve karenge tabhi naya price lagega.</div>
    <div class="secure-line">${ic('shield')} 100% surakshit booking • Payment kaam ke baad</div>
  </div></div>
  <div class="sticky-foot"><p class="foot-note">${ic('lock')} Aapka number mistri ko nahi dikhega</p><button class="btn-orange w100" data-action="book-now" type="button">Book Karo</button></div>`;
}

function viewConfirmed() {
  const b = state.booking; if (!b) return viewHome();
  const shopName = b.vendor ? b.vendor.shop_name : 'Mistri';
  return `<div class="view-scroll enter"><div class="confirm-wrap">
    <div class="success-ring">${ic('check')}</div>
    <h1>Booking Confirm!</h1>
    <p class="confirm-sub">${esc(shopName)} ko aapki booking mil gayi hai. Wo accept karke ya naya quote bhej kar jawab denge.</p>
    <div class="booking-id">Booking ID <b>#${esc(b.code)}</b></div>
    <div class="confirm-card">
      <div class="confirm-row"><span class="cr-left">${ic('store')} Mistri</span><b>${esc(shopName)}</b></div>
      <div class="confirm-row"><span class="cr-left">${ic('wrench')} Kaam</span><b>${b.items.map(i => esc(i.name)).join(' + ')}</b></div>
      <div class="confirm-row"><span class="cr-left">${ic('calendar')} Samay</span><b>${fmtDate(b.date)} • ${esc(b.time)}</b></div>
      <div class="confirm-row total"><span>Total (payment kaam ke baad)</span><b>${money(b.total)}</b></div>
    </div>
    <div class="secure-line">${ic('lock')} Aapka number hidden rahega • Secure call</div>
    <button class="btn-green w100" data-action="track-booking" type="button" style="margin-top:10px">Track Booking ${ic('arrow-right')}</button>
    <button class="link-btn" data-action="go-home" type="button">Home par wapas jayein</button>
  </div></div>`;
}

function bookingActions(b) {
  const meta = STATUS[b.status] || STATUS.new;
  if (b.status === 'quoted') {
    return `<div class="quote-box"><div class="qb-head">${ic('send')} Dukaan Wala ka naya quote</div><div class="qb-amt"><b>${money(b.quote_amount)}</b><span>${b.quote_mins} minute</span></div>${b.quote_msg ? `<p>“${esc(b.quote_msg)}”</p>` : ''}</div>
      <div class="booking-actions quote-actions"><button class="btn-green" data-action="approve-quote" data-id="${b.id}" type="button">${ic('check')} Quote Approve</button><button class="btn-outline" data-action="decline-quote" data-id="${b.id}" type="button">Decline</button></div>`;
  }
  if (b.status === 'payment_pending') {
    return `<div class="pay-due">${ic('wallet')}<span><b>Payment baki: ${money(b.total)}</b><br>UPI se pay karein — payment turant system me record hogi.</span></div>
      <div class="booking-actions single" style="margin-top:8px"><button class="pay-cta" data-action="pay-booking" data-id="${b.id}" type="button">${ic('wallet')} UPI se ${money(b.total)} Pay Karein</button></div>`;
  }
  let html = '';
  if (b.status === 'completed') {
    if (b.reviewed && b.review) {
      html += `<div class="review-done">${ic('star', 'fill')}<span>Aapka review: ${reviewStars(b.review.rating)} — “${esc(b.review.comment || 'Badhiya service')}”</span></div>`;
    } else if (state.reviewFor === b.id) {
      html += `<div class="review-box"><h4>${esc(b.vendor ? b.vendor.shop_name : 'Mistri')} ko rating dein</h4>
        <div class="star-row">${[1, 2, 3, 4, 5].map(n => `<button class="star-btn ${state.reviewRating >= n ? 'on' : ''}" data-review-star="${n}" type="button" aria-label="${n} star">★</button>`).join('')}</div>
        <div class="review-row"><input id="reviewText" type="text" maxlength="300" placeholder="Apna anubhav likhein (optional)" value="${esc(state.reviewText)}"><button class="btn-green" data-action="submit-review" data-id="${b.id}" type="button">Bhejein</button></div></div>`;
    } else {
      html += `<div class="booking-actions single"><button class="btn-green" data-action="open-review" data-id="${b.id}" type="button">${ic('star', 'fill')} Review Dein</button></div>`;
    }
  }
  const canCancel = ['new', 'quoted', 'accepted'].includes(b.status);
  const canDispute = !['new', 'quoted', 'cancelled', 'rejected'].includes(b.status);
  const more = [];
  if (canCancel) more.push(`<button class="mini-link danger" data-action="cancel-booking" data-id="${b.id}" type="button">Booking cancel karein</button>`);
  if (canDispute && state.disputeDone[b.id]) more.push(`<span class="mini-link">Dispute darj: ${esc(state.disputeDone[b.id])}</span>`);
  else if (canDispute && state.disputeFor !== b.id) more.push(`<button class="mini-link danger" data-action="open-dispute" data-id="${b.id}" type="button">Problem? Dispute karein</button>`);
  if (more.length) html += `<div class="bc-more">${more.join('')}</div>`;
  if (state.disputeFor === b.id) {
    html += `<div class="dispute-box"><input id="disputeSubject" type="text" maxlength="300" placeholder="Problem likhein…" value="${esc(state.disputeText)}"><button class="btn-outline" data-action="submit-dispute" data-id="${b.id}" type="button">Bhejein</button></div>`;
  }
  return html;
}

function bookingCardHtml(b) {
  const meta = STATUS[b.status] || STATUS.new;
  const labels = ['Booking', 'Accept', 'On the Way', 'Complete'];
  const tl = meta.tl.map((c, i) => `<div class="tl-step ${c}">${labels[i]}</div>`).join('');
  const shopName = b.vendor ? b.vendor.shop_name : 'Mistri';
  const catIcon = b.vendor ? (b.vendor.category_icon || catOf(b.category).icon) : 'wrench';
  return `<div class="booking-card">
    <div class="bc-top"><small>#${esc(b.code)} • ${relTime(b.created_at)}</small><span class="status-pill ${meta.cls}">${meta.label}</span></div>
    <div class="bc-shop"><span class="shop-ico tone-${catTone(b.category)}">${ic(catIcon)}</span><div><strong>${esc(shopName)}</strong><small>${meta.note}</small></div></div>
    <div class="bc-items">
      ${b.items.map(i => `<div class="bc-item"><span>${esc(i.name)}${i.qty > 1 ? ' × ' + i.qty : ''}</span><b>${money(Number(i.price) * Number(i.qty))}</b></div>`).join('')}
      <div class="bc-item" style="border-top:1px dashed #e1e7de;margin-top:4px;padding-top:5px"><span>${ic('calendar')} ${fmtDate(b.date)} • ${esc(b.time)}</span><b>${money(b.total)}</b></div>
    </div>
    ${b.status !== 'completed' ? `<div class="timeline">${tl}</div>` : ''}
    ${bookingActions(b)}
  </div>`;
}

function viewBookings() {
  let body;
  if (state.bookingsLoading) body = `<div class="empty-block"><div class="big-ic">${ic('calendar')}</div><h3>Bookings load ho rahi hain…</h3></div>`;
  else if (!state.myBookings.length) body = `<div class="empty-block"><div class="big-ic">${ic('calendar')}</div><h3>Abhi koi booking nahi</h3><p>Bike repair, bijli, plumber, washing machine ya krishi seva — koi bhi kaam book karein, status yahan dikhega.</p><button class="btn-green" data-nav="home" type="button" style="margin-top:12px;height:40px;padding:0 18px">Seva Book Karein</button></div>`;
  else body = state.myBookings.map(bookingCardHtml).join('') + `<div class="info-strip">${ic('shield')} Payment kaam poora hone ke baad hoti hai. Mistri ka number hidden rehta hai — call app ke through lagti hai.</div>`;
  return `<div class="plain-head"><div><div class="eyebrow">APNA MISTRI</div><h2>Meri Bookings</h2></div><div style="display:flex;align-items:center;gap:8px"><button class="icon-btn" data-action="refresh-bookings" type="button" aria-label="Refresh">${ic('refresh')}</button><span class="avatar orange">${esc(initials(state.user.name))}</span></div></div>
  <div class="view-scroll enter"><div class="bookings-wrap">${body}</div></div>${navCustomer('bookings')}`;
}

function viewHelp() {
  return `<div class="plain-head"><div><div class="eyebrow">APNA MISTRI</div><h2>Madad Chahiye?</h2></div><span class="avatar green">${ic('headphones')}</span></div>
  <div class="view-scroll enter"><div class="help-wrap">
    <div class="sum-shop" style="background:#fff;border:1px solid #e4e9e1;border-radius:14px;padding:10px 11px;margin-bottom:9px"><span class="avatar orange">${esc(initials(state.user.name))}</span><div><strong>${esc(state.user.name)}</strong><small>${esc(state.user.phone)} • ${esc(state.user.area)}</small></div></div>
    <button class="help-card" data-action="pick-area-open" type="button"><span class="h-ic">${ic('pin')}</span><div><strong>Apna area badlein</strong><small>Abhi: ${esc(state.user.area)} — mistri isi area se dhoonde jayenge</small></div><span class="chev">${ic('chev')}</span></button>
    <button class="help-card" data-action="help-support" type="button"><span class="h-ic">${ic('phone')}</span><div><strong>Support ko call karein</strong><small>Roz 8 AM – 9 PM • Hindi & Chhattisgarhi</small></div><span class="chev">${ic('chev')}</span></button>
    <button class="help-card" data-action="help-safety" type="button"><span class="h-ic">${ic('shield')}</span><div><strong>Safety & Privacy</strong><small>Number hidden, verified mistri, secure payment</small></div><span class="chev">${ic('chev')}</span></button>
    <div class="faq-box">
      <h3>Aam sawal</h3>
      <div class="faq-item"><b>Mistri ka number kaise milega?</b><span>Number hidden rehta hai. CALL button dabane par call Apna Mistri ke through connect hoti hai (abhi ye feature placeholder hai).</span></div>
      <div class="faq-item"><b>Payment kab karna hai?</b><span>Kaam poora hone ke baad. Dukaan Wala “Kaam Poora” karega, phir aap UPI se pay karenge.</span></div>
      <div class="faq-item"><b>Naya quote kya hai?</b><span>Dukaan Wala kaam se pehle naya price aur samay bhej sakta hai. Aap approve karenge tabhi naya amount lagega.</span></div>
      <div class="faq-item"><b>Booking cancel kaise karein?</b><span>“Meri Bookings” me booking card ke niche “Booking cancel karein” par click karein (kaam shuru hone se pehle).</span></div>
    </div>
    <button class="btn-outline w100" data-action="logout" type="button" style="margin-top:10px">Logout</button>
    <p class="auth-hint">Apna Mistri Customer App • Bhilai, Chhattisgarh</p>
  </div></div>${navCustomer('help')}`;
}

function areaSheetHtml() {
  const areas = (state.meta && state.meta.areas) || [];
  return `<div class="sheet-mask"><div class="sheet"><div class="sheet-head"><h3>Apna area chunein</h3><button class="sheet-close" data-action="close-sheet" type="button" aria-label="Close">${ic('x')}</button></div>
    ${areas.map(a => `<button class="area-opt ${state.user.area === a ? 'active' : ''}" data-pick-area="${esc(a)}" type="button">${ic('pin')} ${esc(a)}${state.user.area === a ? '<small>Abhi chuna hua</small>' : ''}</button>`).join('')}
    <p class="auth-hint">Mistri aapke chune hue area se distance ke hisaab se dikhte hain.</p>
  </div></div>`;
}

function viewCustomer() {
  if (state.view === 'search') return viewSearch();
  if (state.view === 'list') return viewList();
  if (state.view === 'detail') return viewDetail();
  if (state.view === 'select') return viewSelect();
  if (state.view === 'schedule') return viewSchedule();
  if (state.view === 'summary') return viewSummary();
  if (state.view === 'confirmed') return viewConfirmed();
  if (state.view === 'bookings') return viewBookings();
  if (state.view === 'help') return viewHelp();
  return viewHome();
}

/* ---------- customer server actions ---------- */
async function loadVendors() {
  const q = new URLSearchParams({ category: state.category || '', area: state.user.area, range: String(state.range) });
  const data = await api('/vendors?' + q.toString());
  state.vendors = data.vendors;
}
async function openCategory(key) {
  state.category = key; state.range = 5; state.vendors = []; state.listLoading = true; state.view = 'list'; state.areaPick = false;
  state.navDir = 'forward';
  render();
  try { await loadVendors(); } finally { state.listLoading = false; state.navDir = 'stagger'; }
  render();
}
async function openShop(id) {
  const data = await api(`/vendors/${id}?area=${encodeURIComponent(state.user.area)}`);
  state.shop = data.vendor; state.picked = {}; state.problem = '';
  state.view = 'detail'; state.navDir = 'forward'; render();
}
async function runSearch(q) {
  state.searchQ = q;
  const term = q.trim();
  if (!term) { state.searchResults = null; const r = $('#searchResults'); if (r) r.innerHTML = searchResultsHtml(); return; }
  try {
    const data = await api('/vendors?' + new URLSearchParams({ q: term, area: state.user.area, range: '10' }).toString());
    if (state.searchQ.trim() !== term) return;
    state.searchResults = data.vendors;
  } catch { state.searchResults = []; }
  const r = $('#searchResults'); if (r) r.innerHTML = searchResultsHtml();
}
async function loadMyBookings() {
  const data = await api('/bookings');
  state.myBookings = data.bookings;
}
async function openBookings(highlightId) {
  const wasBookings = state.view === 'bookings';
  state.view = 'bookings'; state.bookingsLoading = true; state.areaPick = false; state.reviewFor = null; state.disputeFor = null;
  if (highlightId) state.booking = state.myBookings.find(b => b.id === highlightId) || state.booking;
  if (!wasBookings && !state.navDir) state.navDir = highlightId ? 'forward' : 'up';
  render();
  try { await loadMyBookings(); } finally { state.bookingsLoading = false; state.navDir = 'stagger'; }
  render();
}
function replaceBooking(updated) {
  const i = state.myBookings.findIndex(b => b.id === updated.id);
  if (i >= 0) state.myBookings[i] = updated; else state.myBookings.unshift(updated);
  if (state.booking && state.booking.id === updated.id) state.booking = updated;
}
async function bookNow() {
  const items = pickedItems().map(s => ({ service_id: s.id, qty: 1 }));
  if (!items.length) { toast('Pehle kam se kam ek kaam chunein.'); return; }
  const data = await api('/bookings', { method: 'POST', body: { vendor_id: state.shop.id, items, date: state.date, time: state.time, problem: state.problem.trim() } });
  state.booking = data.booking; state.myBookings.unshift(data.booking); state.view = 'confirmed'; state.navDir = 'forward';
  render(); toast('Booking confirm ho gayi! Dukaan Wala ko bhej di gayi hai.');
}
async function customerBookingAction(action, id, extra = {}, okMsg = '') {
  const data = await api(`/bookings/${id}/${action}`, { method: 'POST', body: extra });
  if (data.booking) { replaceBooking(data.booking); }
  if (okMsg) toast(okMsg);
  render();
}
async function customerPay(id) {
  const data = await api(`/bookings/${id}/pay`, { method: 'POST', body: {} });
  replaceBooking(data.booking);
  state.reviewFor = null;
  render(); toast(`Payment ho gaya — ${money(data.booking.total)} UPI se diya. Dhanyavaad!`);
}
async function submitReview(id) {
  if (!state.reviewRating) { toast('Pehle 1 se 5 star chunein.'); return; }
  const data = await api(`/bookings/${id}/review`, { method: 'POST', body: { rating: state.reviewRating, comment: state.reviewText.trim() } });
  replaceBooking(data.booking); state.reviewFor = null; state.reviewRating = 0; state.reviewText = '';
  render(); toast('Review bhej diya gaya. Dhanyavaad!');
}
async function submitDispute(id) {
  const subject = state.disputeText.trim();
  if (subject.length < 5) { toast('Problem thoda detail me likhein.'); return; }
  const data = await api(`/bookings/${id}/dispute`, { method: 'POST', body: { subject } });
  state.disputeDone[id] = data.code; state.disputeFor = null; state.disputeText = '';
  render(); toast(`Dispute darj ho gaya — ${data.code}. Admin resolve karega.`);
}

/* ============ VENDOR APP (Dukaan Wala) ============ */
async function loadVendor() {
  const [ov, bk, er] = await Promise.all([api('/vendor/overview'), api('/vendor/bookings'), api('/vendor/earnings')]);
  state.vendor = ov.vendor; state.vendorStats = ov.stats; state.rates = ov.rates;
  state.vendorBookings = bk.bookings; state.earnings = er;
  if (state.calcServiceId == null && ov.rates.length) state.calcServiceId = (ov.rates.find(r => r.name === 'Jutai') || ov.rates[0]).id;
}
function autoPickBooking() {
  const active = state.vendorBookings.find(b => ['new', 'quoted', 'accepted', 'on_the_way', 'payment_pending'].includes(b.status));
  state.activeBookingId = active ? active.id : null;
}
function activeBooking() { return state.vendorBookings.find(b => b.id === state.activeBookingId) || null; }

function partnerNav(active) {
  const item = (id, icon, label) => `<button class="nav-item ${active === id ? 'active' : ''}" data-vtab="${id}" type="button">${ic(icon)}<span>${label}</span></button>`;
  return `<div class="bottom-nav partner-nav">${item('home', 'home', 'Home')}${item('bookings', 'calendar', 'Bookings')}${item('rates', 'sliders', 'Rates')}${item('earnings', 'wallet', 'Earnings')}${item('support', 'headphones', 'Support')}</div>`;
}
function partnerHeader() {
  const v = state.vendor || {};
  return `<div class="partner-head"><h2>Dukaan Wala Dashboard</h2><div class="vendor-head-actions"><button class="ph-btn" data-action="vendor-refresh" type="button" aria-label="Refresh">${ic('refresh')}</button><span class="avatar orange">${esc(initials(v.shop_name || state.user.name))}</span></div></div>`;
}
function pBrandline() {
  const v = state.vendor || {};
  return `<div class="p-brandline"><span>Apna Mistri</span>${v.verified ? `<span class="verified">${ic('check')} Verified Partner</span>` : `<span class="verified" style="color:#9a5713">${ic('clock')} Verification Pending</span>`}</div>`;
}
function pendingCardHtml() {
  const v = state.vendor || {};
  return `<div class="pending-card">
    <div class="pc-ic">${ic('clock')}</div>
    <h3>Verification Pending</h3>
    <p>${esc(v.shop_name || 'Aapki dukaan')} register ho gayi hai. Admin verify karega, uske baad customer ko aapki dukaan dikhegi aur booking aana shuru hogi.</p>
    <div class="pending-steps">
      <div>${ic('check')} <span>Dukaan profile ban gayi — ${esc(v.category_name || '')}, ${esc(v.area || '')}</span></div>
      <div class="wait">${ic('clock')} <span>Admin verification ka intezaar</span></div>
      <div>${ic('sliders')} <span>Tab tak Rates tab me apne rate set kar lein</span></div>
      <div>${ic('bell')} <span>Verify hote hi nayi booking Home par dikhegi</span></div>
    </div>
    <button class="btn-orange w100" data-vtab="rates" type="button">${ic('sliders')} Apne Rates Set Karein</button>
  </div>`;
}
function customerLoc(b) { const c = b.customer || {}; return `${esc(c.area || 'Bhilai')}${c.distance_km != null ? ' • ' + c.distance_km + ' km door' : ''}`; }
function itemRowsHtml(b) {
  return b.items.map(i => `<div class="row"><span>${esc(i.name)}${i.qty > 1 ? ' × ' + i.qty : ''}</span><b>${money(Number(i.price) * Number(i.qty))}</b></div>`).join('');
}

function vendorHomeBody() {
  const v = state.vendor || {};
  if (!v.verified) return `${pBrandline()}<div class="p-title-row"><h2>New Booking</h2><span class="time-pill">Verification pending</span></div>${pendingCardHtml()}<div class="secure-strip">${ic('shield')} Admin verify karte hi aapki dukaan customer app me live ho jayegi.</div>`;
  const b = activeBooking();
  if (!b) {
    return `${pBrandline()}<div class="p-title-row"><h2>New Booking</h2><span class="time-pill">Abhi koi active booking nahi</span></div>
      <div class="p-empty"><div class="big-ic">${ic('bell')}</div><h3>Nayi booking ka intezaar</h3><p>Customer jab aapko book karega, booking turant yahan dikhegi. “Refresh” dabakar abhi check karein.</p><button class="btn-orange" data-action="vendor-refresh" type="button">${ic('refresh')} Refresh Karein</button></div>
      <div class="secure-strip">${ic('shield')} Verified partner hone ke naate aapko apne area ke customer milte hain. Aapki rating ${v.rating_count ? v.rating + ' ★' : 'nayi hai'}.</div>`;
  }
  const cust = b.customer || {};
  const loc = `<div class="p-loc">${ic('pin')} ${customerLoc(b)}</div>`;
  if (b.status === 'new') {
    return `${pBrandline()}<div class="p-title-row"><h2>New Booking</h2><span class="time-pill">${relTime(b.created_at)} • abhi action lein</span></div>
      <div class="p-card">
        <div class="p-badges"><span class="badge-new">${ic('spark')} NEW BOOKING</span><span class="badge-secure">${ic('shield')} Number Hidden • Secure Call</span></div>
        <div class="p-cust"><span class="avatar orange">${esc(initials(cust.name))}</span><div><small>Customer</small><strong>${esc(cust.name)}</strong></div></div>
        ${loc}
        <div class="p-block">${itemRowsHtml(b)}<div class="row"><span>${ic('calendar')} ${fmtDate(b.date)} • ${esc(b.time)}</span><b>${esc(b.code)}</b></div>${b.problem ? `<div class="row"><span>Problem: ${esc(b.problem)}</span></div>` : ''}</div>
        <div class="p-stats quote">
          <label class="p-stat p-stat-edit"><span class="p-stat-ic money">₹</span><span>Kitna Lagega</span><span class="p-quote-field"><span>Rs</span><input id="quoteAmount" type="number" min="0" max="999999" value="${b.quote_amount ?? b.total}" inputmode="numeric" aria-label="Kitna lagega"></span></label>
          <label class="p-stat p-stat-edit"><span class="p-stat-ic time">${ic('clock')}</span><span>Kitna Time</span><span class="p-quote-field"><input id="quoteMins" type="number" min="10" max="480" step="5" value="${b.quote_mins ?? b.eta_minutes}" inputmode="numeric" aria-label="Kitna time"><span>Min</span></span></label>
        </div>
        <button class="p-call" data-action="secure-call" data-name="${esc(cust.name)}" type="button">${ic('phone')} Call Customer</button>
        <div class="p-hide">${ic('lock')} Number Hide Rahega</div>
        <div class="p-msg"><input id="partnerMsg" type="text" maxlength="200" placeholder="Message customer… (optional)" value="${esc(b.quote_msg || '')}" autocomplete="off">${ic('send')}</div>
        <div class="p-accept-row"><button class="p-quote-btn" data-action="vendor-send-quote" data-id="${b.id}" type="button">${ic('send')} Send Quote</button><button class="p-accept" data-action="vendor-accept" data-id="${b.id}" type="button">${ic('check')} Accept Booking</button></div>
        <button class="p-reject-link" data-action="vendor-reject" data-id="${b.id}" type="button">Booking reject karein</button>
      </div>
      <div class="secure-strip">${ic('help')} Accept karne par booking confirm ho jayegi. Naya price chahiye to “Send Quote” dabayein — customer approve karega tabhi naya amount lagega.</div>`;
  }
  if (b.status === 'quoted') {
    return `${pBrandline()}<div class="p-title-row"><h2>Quote Bheja Gaya</h2><span class="time-pill">Customer approval ka intezaar</span></div>
      <div class="p-banner warm"><span class="b-ic">${ic('send')}</span><div><strong>Quote customer ko mil gaya</strong><small>Approve hone par booking confirm hogi. Tab tak aap quote badal sakte hain.</small></div></div>
      <div class="p-card">
        <div class="p-cust"><span class="avatar orange">${esc(initials(cust.name))}</span><div><small>Customer</small><strong>${esc(cust.name)}</strong></div></div>${loc}
        <div class="p-block">${itemRowsHtml(b)}<div class="row"><span>${ic('calendar')} ${fmtDate(b.date)} • ${esc(b.time)}</span><b>${esc(b.code)}</b></div><div class="row total"><span>Naya quote • ${b.quote_mins} min</span><b>${money(b.quote_amount)}</b></div></div>
        ${b.quote_msg ? `<div class="quote-msg">“${esc(b.quote_msg)}”</div>` : ''}
        <div class="p-actions"><button class="p-call" data-action="vendor-withdraw" data-id="${b.id}" type="button">${ic('edit')} Quote Badlein</button><button class="p-call" data-action="secure-call" data-name="${esc(cust.name)}" type="button">${ic('phone')} Call Customer</button></div>
      </div>
      <div class="secure-strip">${ic('help')} Customer quote approve karega tabhi naya price lagega. Approve hone par booking “Accepted” ho jayegi.</div>`;
  }
  if (b.status === 'accepted' || b.status === 'on_the_way') {
    const accepted = b.status === 'accepted';
    return `${pBrandline()}<div class="p-title-row"><h2>${accepted ? 'Booking Accepted' : 'On the Way'}</h2><span class="time-pill">${accepted ? 'Ab nikalne ke liye taiyar' : 'Customer ko update mil gaya'}</span></div>
      <div class="p-banner ${accepted ? '' : 'warm'}"><span class="b-ic">${ic(accepted ? 'check' : 'truck')}</span><div><strong>${accepted ? 'Booking Accepted!' : 'Aap raaste me hain'}</strong><small>${accepted ? 'Customer ko aapka accept mil gaya hai.' : 'Kaam poora hone par payment request customer ko jayegi.'}</small></div></div>
      <div class="p-card">
        <div class="p-cust"><span class="avatar orange">${esc(initials(cust.name))}</span><div><small>Customer</small><strong>${esc(cust.name)}</strong></div></div>${loc}
        <div class="p-block">${itemRowsHtml(b)}<div class="row"><span>${ic('calendar')} Samay</span><b>${fmtDate(b.date)} • ${esc(b.time)}</b></div>${b.problem ? `<div class="row"><span>Problem: ${esc(b.problem)}</span></div>` : ''}<div class="row total"><span>Total • ${b.eta_minutes} min ka kaam</span><b>${money(b.total)}</b></div></div>
        <div class="p-actions">${accepted ? `<button class="btn-orange" data-action="vendor-start" data-id="${b.id}" type="button">${ic('truck')} On the Way ${ic('arrow-right')}</button>` : `<button class="btn-green" data-action="vendor-complete" data-id="${b.id}" type="button">Kaam Poora Karein ${ic('check')}</button>`}<button class="p-call" data-action="secure-call" data-name="${esc(cust.name)}" type="button">${ic('phone')} Call Customer</button></div>
      </div>
      <div class="secure-strip">${ic('lock')} Customer ka number hidden hai. Call Apna Mistri ke through jayegi.</div>`;
  }
  if (b.status === 'payment_pending') {
    return `${pBrandline()}<div class="p-title-row"><h2>Payment Baki</h2><span class="time-pill">Kaam poora • ${money(b.total)}</span></div>
      <div class="p-banner warm"><span class="b-ic">${ic('wallet')}</span><div><strong>Kaam poora ho gaya!</strong><small>Customer app se UPI payment kar sakta hai, ya aap cash/UPI milne par niche mark karein.</small></div></div>
      <div class="p-card">
        <div class="p-cust"><span class="avatar orange">${esc(initials(cust.name))}</span><div><small>Customer</small><strong>${esc(cust.name)}</strong></div></div>${loc}
        <div class="p-block">${itemRowsHtml(b)}<div class="row total"><span>Customer ko lena hai</span><b>${money(b.total)}</b></div><div class="row"><span>Aapki payout (commission ${b.commission_pct}% ke baad)</span><b>${money(b.vendor_payout)}</b></div></div>
        <div class="p-actions">
          <button class="btn-green" data-action="vendor-collect" data-id="${b.id}" data-method="upi" type="button">${ic('wallet')} UPI Payment Mila — ${money(b.total)}</button>
          <button class="btn-orange" data-action="vendor-collect" data-id="${b.id}" data-method="cash" type="button">${ic('check')} Cash Mila — ${money(b.total)}</button>
          <button class="p-call" data-action="secure-call" data-name="${esc(cust.name)}" type="button">${ic('phone')} Call Customer</button>
        </div>
      </div>
      <div class="secure-strip">${ic('wallet')} Payment mark hote hi aapki payout wallet me jud jayegi. Admin payout process karne par wo “Paid” ho jayegi.</div>`;
  }
  if (b.status === 'completed') {
    return `${pBrandline()}<div class="p-title-row"><h2>Payment Mila!</h2><span class="time-pill">Completed</span></div>
      <div class="payment-card">
        <div class="success-ring small">${ic('check')}</div>
        <h2>Payment Mila!</h2>
        <p>${esc(cust.name)} ne ${b.payment_method === 'cash' ? 'cash' : 'UPI'} se payment kar diya. Aapki payout wallet me add ho gayi.</p>
        <div class="earn-big">${money(b.vendor_payout)}</div>
        <div class="earn-label">Aapki payout (commission ke baad)</div>
        <div class="pay-split"><div><span>Customer paid</span><b>${money(b.total)}</b></div><div><span>Platform commission (${b.commission_pct}%)</span><b>−${money(b.commission_amount)}</b></div></div>
        <button class="btn-green w100" data-vtab="earnings" type="button">Earnings Dekhein ${ic('arrow-right')}</button>
      </div>
      <div class="secure-strip">${ic('shield')} Payout status “Pending” rahega jab tak Admin use process na kare. Earnings tab me poora hisaab dekhein.</div>`;
  }
  return `${pBrandline()}<div class="p-empty"><div class="big-ic">${ic('bell')}</div><h3>Nayi booking ka intezaar</h3><p>Refresh karke nayi booking check karein.</p><button class="btn-orange" data-action="vendor-refresh" type="button">${ic('refresh')} Refresh Karein</button></div>`;
}

function vendorBookingsBody() {
  const list = state.vendorBookings;
  const body = list.length ? list.map(b => {
    const meta = STATUS[b.status] || STATUS.new;
    return `<div class="p-card" style="margin-bottom:9px">
      <div class="bc-top"><small>#${esc(b.code)} • ${relTime(b.created_at)}</small><span class="status-pill ${meta.cls}">${meta.label}</span></div>
      <div class="p-cust"><span class="avatar orange">${esc(initials(b.customer ? b.customer.name : 'C'))}</span><div><small>${esc(b.customer ? b.customer.area : '')}</small><strong>${esc(b.customer ? b.customer.name : 'Customer')}</strong></div></div>
      <div class="p-block">${itemRowsHtml(b)}<div class="row"><span>${ic('calendar')} ${fmtDate(b.date)} • ${esc(b.time)}</span><b>${b.customer && b.customer.distance_km != null ? b.customer.distance_km + ' km' : ''}</b></div><div class="row total"><span>Total</span><b>${money(b.total)}</b></div></div>
      <button class="p-call" data-action="vendor-open-booking" data-id="${b.id}" type="button">Booking Kholein ${ic('arrow-right')}</button>
    </div>`;
  }).join('') : `<div class="p-empty"><div class="big-ic">${ic('calendar')}</div><h3>Koi booking nahi</h3><p>Nayi booking aane par yahan dikhegi. Customer app se booking hone par refresh karein.</p></div>`;
  return `${pBrandline()}<div class="p-title-row"><h2>Bookings</h2><span class="time-pill">${list.length} total</span></div>${body}`;
}

function rateRowsHtml() {
  const v = state.vendor || {};
  const krishi = v.category === 'krishi';
  const cats = ['tractor', 'leaf', 'tractor', 'wrench', 'wrench'];
  return (state.rates || []).map((r, i) => `<div class="rate-edit-row">
    <span class="re-ic ${i % 2 ? 'green' : ''}">${ic(krishi ? cats[i % cats.length] : serviceIcon(v.category, i))}</span>
    <div class="re-txt"><strong>${esc(r.name)}</strong><small>${esc(r.name_hi || '')}</small></div>
    <label class="re-field"><span>₹</span><input type="number" min="0" max="1000000" value="${r.price}" data-rate-id="${r.id}" aria-label="${esc(r.name)} rate"><small>${krishi ? '/ghanta' : (UNIT_LABEL[r.unit] || '/kaam')}</small></label>
  </div>`).join('');
}
function calcState() {
  const rates = state.rates || [];
  const svc = rates.find(r => r.id === Number(state.calcServiceId)) || rates.find(r => r.name === 'Jutai') || rates[0];
  const mins = Math.max(15, Math.min(480, Number(state.calcMins) || 90));
  let rate = svc ? Number(svc.price) : 0;
  const inputEl = svc ? $(`[data-rate-id="${svc.id}"]`) : null;
  if (inputEl && inputEl.value !== '') { const v = Number(inputEl.value); if (Number.isFinite(v) && v >= 0) rate = v; }
  const hours = Math.round(mins / 6) / 10;
  const total = Math.round((mins / 60) * rate);
  return { svc, mins, rate, hours, total };
}
function updateCalcPreview() {
  const minsEl = $('#calcMins'); if (!minsEl) return;
  const svcEl = $('#calcService');
  const m = Math.max(15, Math.min(480, Number(minsEl.value) || 90));
  state.calcMins = m;
  if (svcEl && svcEl.value) state.calcServiceId = Number(svcEl.value);
  const c = calcState();
  const a = $('#calcHoursLabel'), b = $('#calcLine'), t = $('#calcTotal'); const payBtn = $('#calcPayBtn');
  if (a) a.textContent = `${c.mins} minute = ${c.hours} ghanta`;
  if (b) b.textContent = `${c.hours} × ₹${c.rate.toLocaleString('en-IN')} = ₹${c.total.toLocaleString('en-IN')}`;
  if (t) t.textContent = c.total.toLocaleString('en-IN');
  if (payBtn) payBtn.dataset.amount = c.total;
}
function vendorRatesBody() {
  const v = state.vendor || {};
  const krishi = v.category === 'krishi';
  const rates = state.rates || [];
  const c = calcState();
  const calc = krishi ? `<div class="rate-calc">
      <div class="rc-head"><span class="rc-ic">${ic('check')}</span><div><strong>Kaam Khatam — Payment</strong><small>Malik ka payment hisaab lagayein</small></div></div>
      <div class="rc-box">
        <div class="rc-row"><span>Kaam ka samay</span><b><input id="calcMins" class="calc-mins" type="number" min="15" max="480" step="5" value="${c.mins}"> minute</b></div>
        <div class="rc-row"><span>Service</span><select id="calcService">${rates.map(r => `<option value="${r.id}" ${c.svc && r.id === c.svc.id ? 'selected' : ''}>${esc(r.name)} — ₹${Number(r.price).toLocaleString('en-IN')}/ghanta</option>`).join('')}</select></div>
      </div>
      <div class="calc-strip"><span>Payment Calculation</span><b id="calcHoursLabel">${c.mins} minute = ${c.hours} ghanta</b><strong id="calcLine">${c.hours} × ₹${c.rate.toLocaleString('en-IN')} = ₹${c.total.toLocaleString('en-IN')}</strong></div>
      <div class="calc-total"><small>Total Payment</small><div><span>₹</span><b id="calcTotal">${c.total.toLocaleString('en-IN')}</b></div><em>Rate × samay se auto-calculate</em></div>
      <button class="btn-orange w100" id="calcPayBtn" data-action="vendor-calc-payment" data-amount="${c.total}" type="button">${ic('send')} Payment Hisaab Copy Karein</button>
    </div>` : `<div class="rate-calc simple"><div class="rc-head"><span class="rc-ic">${ic('wallet')}</span><div><strong>Payment kaise milta hai?</strong><small>Kaam poora hone par customer app se UPI payment hoti hai, ya aap cash/UPI collect karke mark karte hain.</small></div></div></div>`;
  return `${pBrandline()}<div class="p-title-row"><h2>Apna Rate Dalein</h2><span class="time-pill">${krishi ? 'Prati ghanta' : 'Prati kaam'}</span></div>
    ${!v.verified ? `<div class="p-banner warm"><span class="b-ic">${ic('clock')}</span><div><strong>Verification pending</strong><small>Rates save kar sakte hain. Customer ko ye rate verification ke baad dikhega.</small></div></div>` : ''}
    <div class="rates-intro">${ic('edit')} Apne services ke liye rate set karein. Save karte hi customer app me wahi rate dikhega.</div>
    <div class="rate-edit-list">${rateRowsHtml()}</div>
    <button class="btn-green w100" data-action="vendor-save-rates" type="button">Rates Save Karein ${ic('check')}</button>
    ${calc}
    <p class="vendor-note">Rates Admin service price control se bhi update hote hain. Customer ko hamesha latest saved rate dikhta hai.</p>`;
}

function vendorEarningsBody() {
  const e = state.earnings || { list: [], totals: { earned: 0, pending: 0, paid_out: 0, completed_jobs: 0 } };
  const t = e.totals; const v = state.vendor || {};
  const rows = e.list.length ? e.list.map(p => `<div class="pay-row"><span class="pr-ic">${ic(p.status === 'paid' ? 'check' : 'clock')}</span><div><strong>${esc(p.customer_name)} • #${esc(p.booking_code)}</strong><small>${fmtDate(p.created_at)} • ${p.method === 'cash' ? 'Cash' : 'UPI'} • ${p.status === 'paid' ? 'Payout mil gaya' : 'Payout pending'}</small></div><span class="pay-amt">+${money(p.amount)}</span></div>`).join('') : `<div class="pay-empty">Abhi koi payment nahi mila. Booking complete karne par payout yahan dikhegi.</div>`;
  return `${pBrandline()}<div class="p-title-row"><h2>Earnings</h2><span class="time-pill">${t.completed_jobs} paid jobs</span></div>
    <div class="earn-hero">
      <small>Total kamai (commission ke baad)</small>
      <div class="amount">${money(t.earned)}</div>
      <div class="earn-meta"><div>Pending payout<b>${money(t.pending)}</b></div><div>Paid out<b>${money(t.paid_out)}</b></div><div>Rating<b>${v.rating_count ? v.rating + ' ★' : 'New'}</b></div></div>
    </div>
    <div class="pay-list"><h3>Payment history</h3>${rows}</div>
    <p class="p-note">Har payout = customer payment − platform commission (${v.category === 'krishi' ? 'Krishi' : 'service'} booking ke time ka rate). Admin “Payouts Process Karein” dabane par pending payout “Paid” ban jata hai.</p>`;
}

function vendorSupportBody() {
  const v = state.vendor || {};
  return `${pBrandline()}<div class="p-title-row"><h2>Partner Support</h2><span class="time-pill">${v.verified ? 'Verified' : 'Pending'}</span></div>
    <div class="sum-shop" style="background:#fff;border:1px solid #e6ebe3;border-radius:14px;padding:10px 11px;margin-bottom:9px"><span class="avatar green">${esc(initials(v.shop_name || state.user.name))}</span><div><strong>${esc(v.shop_name || '')}</strong><small>${esc(v.owner_name || state.user.name)} • ${esc(v.phone || state.user.phone)}</small><small>${esc(v.category_name || '')} • ${esc(v.area || '')}</small></div></div>
    ${v.verified ? `<div class="vendor-open-row"><div>Dukaan status<small>${v.open ? 'Customer ko aapki dukaan dikh rahi hai' : 'Band hai — customer ko nahi dikhegi'}</small></div><button class="toggle-pill ${v.open ? '' : 'off'}" data-action="vendor-toggle-open" type="button">${v.open ? 'Open' : 'Closed'} — badlein</button></div>` : ''}
    <button class="help-card" data-action="help-support" type="button"><span class="h-ic">${ic('phone')}</span><div><strong>Partner helpline</strong><small>Booking, payment ya customer problem</small></div><span class="chev">${ic('chev')}</span></button>
    <button class="help-card" data-action="help-support" type="button"><span class="h-ic">${ic('wallet')}</span><div><strong>Payment & payout</strong><small>Earnings aur settlement se jude sawal</small></div><span class="chev">${ic('chev')}</span></button>
    <button class="help-card" data-action="help-support" type="button"><span class="h-ic">${ic('shield')}</span><div><strong>Account & verification</strong><small>Admin aapki dukaan verify karta hai — status upar dikhta hai</small></div><span class="chev">${ic('chev')}</span></button>
    <button class="btn-outline w100" data-action="logout" type="button" style="margin-top:4px">Logout</button>
    <p class="p-note">Apna Mistri Dukaan Wala App • Bhilai, Chhattisgarh</p>`;
}

function viewVendor() {
  const v = state.vendor || {};
  let body = '';
  if (state.vtab === 'bookings') body = vendorBookingsBody();
  else if (state.vtab === 'rates') body = vendorRatesBody();
  else if (state.vtab === 'earnings') body = vendorEarningsBody();
  else if (state.vtab === 'support') body = vendorSupportBody();
  else body = vendorHomeBody();
  return `${partnerHeader()}<div class="view-scroll partner enter"><div class="partner-wrap">${body}</div></div>${partnerNav(state.vtab)}`;
}

/* ---------- vendor server actions ---------- */
async function openVendorTab(tab) {
  const changed = state.vtab !== tab;
  state.vtab = tab; state.areaPick = false;
  if (tab === 'home' || tab === 'bookings') { await loadVendor(); autoPickBooking(); state.navDir = changed ? 'up' : null; render(); return; }
  if (tab === 'earnings') { state.earnings = await api('/vendor/earnings'); state.navDir = changed ? 'up' : null; render(); return; }
  if (tab === 'rates') {
    const data = await api('/vendor/rates'); state.rates = data.rates;
    if (!state.rates.some(r => r.id === state.calcServiceId)) state.calcServiceId = (state.rates.find(r => r.name === 'Jutai') || state.rates[0] || {}).id ?? null;
    state.navDir = changed ? 'up' : null; render(); return;
  }
  state.navDir = changed ? 'up' : null; render();
}
function quoteInputs() {
  const aEl = $('#quoteAmount'), mEl = $('#quoteMins'), msgEl = $('#partnerMsg');
  const amount = aEl ? Number(aEl.value) : NaN;
  const mins = mEl ? Number(mEl.value) : NaN;
  if (!Number.isFinite(amount) || amount < 0 || amount > 1000000) { toast('Sahi amount likhein.'); return null; }
  if (!Number.isFinite(mins) || mins < 10 || mins > 480) { toast('Samay 10 se 480 minute ke beech likhein.'); return null; }
  return { amount: Math.round(amount), eta_minutes: Math.round(mins), message: msgEl ? msgEl.value.trim() : '' };
}
async function vendorBookingAction(action, id, body = {}, okMsg = '', clearPick = false) {
  const data = await api(`/vendor/bookings/${id}/${action}`, { method: 'POST', body });
  await loadVendor();
  if (clearPick) { state.activeBookingId = null; autoPickBooking(); } else if (data.booking) state.activeBookingId = data.booking.id;
  render(); if (okMsg) toast(okMsg);
}
async function saveVendorRates() {
  const rates = $$('[data-rate-id]').map(el => ({ id: Number(el.dataset.rateId), price: Number(el.value) }));
  if (rates.some(r => !Number.isFinite(r.price) || r.price < 0 || r.price > 1000000)) { toast('Har rate sahi number me likhein.'); return; }
  const sc = $('.view-scroll', appEl); const top = sc ? sc.scrollTop : 0;
  await api('/vendor/rates', { method: 'PUT', body: { rates } });
  await loadVendor();
  render({ scrollTop: top }); toast('Rates save ho gaye. Customer app me ab yahi rate dikhega.');
}
async function vendorRefresh() {
  await loadVendor(); autoPickBooking(); render(); toast('Data refresh ho gaya.');
}

/* ============ SIDE PANEL + RENDER ============ */
const CUSTOMER_STEPS = {
  home: { n: 1, t: 'Apni seva chunein', x: 'Category chunein aur apne area ke verified mistri dekhein.' },
  search: { n: 1, t: 'Mistri dhoondein', x: 'Dukaan ya kaam ke naam se search karein.' },
  list: { n: 2, t: 'Verified mistri, paas me', x: 'Distance, rating aur rate — sab saaf. Range badalkar aur options dekhein.' },
  detail: { n: 3, t: 'Rate pehle se transparent', x: 'Services aur customer reviews dekhein, phir kaam chunein.' },
  select: { n: 3, t: 'Kaam chunein, total dekhein', x: 'Zaroori kaam select karein aur apni problem likhein.' },
  schedule: { n: 4, t: 'Apni date aur time chunein', x: 'Suvidha ke anusar slot chunein.' },
  summary: { n: 5, t: 'Booking se pehle poora hisaab', x: 'Anumaanit samay, platform fee aur total payable dekhein.' },
  confirmed: { n: 6, t: 'Booking confirm!', x: 'Dukaan Wala ko booking mil gayi. Ab status track karein.' },
  bookings: { n: 6, t: 'Track, quote approve, pay', x: 'Accept, On the Way, Payment aur Review — sab ek jagah.' },
  help: { n: 6, t: 'Madad aur account', x: 'Area badlein, sawal dekhein ya logout karein.' }
};
const VENDOR_STEPS = {
  home: { n: 1, t: 'Nayi booking, turant jawab', x: 'Booking accept karein ya naya quote bhejein. Customer ka number hidden rehta hai.' },
  bookings: { n: 2, t: 'Saari bookings ek jagah', x: 'Purani aur nayi bookings ka status dekhein.' },
  rates: { n: 3, t: 'Apne rate, apna control', x: 'Rate save karein — customer app me turant update hoga.' },
  earnings: { n: 4, t: 'Kamai ka poora hisaab', x: 'Payout, commission aur paid/pending status dekhein.' },
  support: { n: 5, t: 'Dukaan aur account', x: 'Dukaan open/close karein, support dekhein ya logout karein.' }
};
const ADMIN_STEP = { n: 1, total: 1, t: 'Poora platform, live data', x: 'Har number database se aata hai. Customer booking karte hi Admin panel me dikhti hai.' };

function updateSide() {
  if (!state.user) return;
  const role = state.user.role;
  const tag = $('#sideTag'), h1 = $('#sideH1'), lede = $('#sideLede'), feat = $('#sideFeat'), card = $('#sideCard');
  const eyebrow = $('#sideEyebrow'), count = $('#sideCount'), title = $('#sideTitle'), text = $('#sideText'), bar = $('#sideBar');
  const actions = $('#sideActions'), hint = $('#sideHint'), userBox = $('#sideUser');
  document.body.dataset.role = role;
  if (userBox) userBox.innerHTML = `<div class="side-user"><span class="avatar ${role === 'admin' ? 'blue' : role === 'vendor' ? 'green' : 'orange'}">${esc(initials(state.user.name))}</span><div><b>${esc(state.user.name)}</b><small>${role === 'admin' ? 'Admin' : role === 'vendor' ? 'Dukaan Wala' : 'Customer'} • ${esc(state.user.phone)}</small></div></div>`;
  let step, total = 1, featureHtml = '', actionHtml = '';
  if (role === 'customer') {
    tag.textContent = 'CUSTOMER APP';
    h1.innerHTML = `Namaste,<br><span class="grad-text">${esc(firstName(state.user.name))}!</span>`;
    lede.textContent = 'Apne area ke verified mistri chunein, rate pehle se dekhein aur booking ko payment tak track karein.';
    featureHtml = `<div class="feat"><span class="feat-ic o">${ic('shield')}</span><div><b>Verified mistri</b><small>Rating aur distance saaf</small></div></div><div class="feat"><span class="feat-ic g">${ic('wrench')}</span><div><b>Saaf rate pehle se</b><small>Kaam chunein, total dekhein</small></div></div><div class="feat"><span class="feat-ic o">${ic('lock')}</span><div><b>Number hidden</b><small>Secure call, private booking</small></div></div><div class="feat"><span class="feat-ic g">${ic('wallet')}</span><div><b>Payment kaam ke baad</b><small>UPI ya cash, turant record</small></div></div>`;
    step = CUSTOMER_STEPS[state.view] || CUSTOMER_STEPS.home; total = 6;
    actionHtml = `<button class="btn btn-dark" data-cnav="${state.view === 'bookings' ? 'home' : 'bookings'}" type="button">${state.view === 'bookings' ? 'Naya booking' : 'Meri Bookings'}</button><button class="btn btn-ghost" data-action="logout" type="button">Logout</button>`;
    hint.textContent = `Area: ${state.user.area}. Aapka number mistri ko nahi dikhta.`;
  } else if (role === 'vendor') {
    tag.textContent = 'DUKAAN WALA APP';
    h1.innerHTML = `Aapki dukaan,<br><span class="grad-text">aapke control me.</span>`;
    lede.textContent = 'Nayi booking accept karein, quote bhejein, rates set karein aur earnings track karein — sab ek app me.';
    featureHtml = `<div class="feat"><span class="feat-ic o">${ic('bell')}</span><div><b>Live booking request</b><small>Accept ya custom quote</small></div></div><div class="feat"><span class="feat-ic g">${ic('lock')}</span><div><b>Hidden number call</b><small>Customer ka number private</small></div></div><div class="feat"><span class="feat-ic o">${ic('sliders')}</span><div><b>Apne rates</b><small>Customer ko turant dikhte hain</small></div></div><div class="feat"><span class="feat-ic g">${ic('wallet')}</span><div><b>Earnings & payout</b><small>Commission ke baad saaf hisaab</small></div></div>`;
    step = VENDOR_STEPS[state.vtab] || VENDOR_STEPS.home; total = 5;
    actionHtml = `<button class="btn btn-dark" data-vtab="${state.vtab === 'home' ? 'rates' : 'home'}" type="button">${state.vtab === 'home' ? 'Rates set karein' : 'Dashboard'}</button><button class="btn btn-ghost" data-action="logout" type="button">Logout</button>`;
    hint.textContent = state.vendor && !state.vendor.verified ? 'Verification pending — Admin verify karega tab dukaan live hogi.' : 'Tip: Home tab par “Refresh” dabakar nayi booking check karein.';
  } else {
    tag.textContent = 'ADMIN PANEL';
    h1.innerHTML = `Poora platform,<br><span class="grad-text">ek panel se.</span>`;
    lede.textContent = 'Users verify karein, bookings aur disputes dekhein, commission & prices control karein aur vendor payouts process karein.';
    featureHtml = '';
    step = ADMIN_STEP; total = 1;
    actionHtml = `<button class="btn btn-ghost" data-action="logout" type="button">Logout</button>`;
    hint.textContent = '';
  }
  feat.innerHTML = featureHtml;
  eyebrow.textContent = role === 'admin' ? 'LIVE DATABASE' : 'LIVE SYSTEM';
  count.textContent = `${String(step.n).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  title.textContent = step.t; text.textContent = step.x;
  bar.style.width = Math.round(step.n / total * 100) + '%';
  actions.innerHTML = actionHtml;
  hint.textContent = hint.textContent || '';
  count.style.display = total === 1 && role === 'admin' ? 'none' : '';
}

function render(opts = {}) {
  if (!state.user) { renderAuth(); return; }
  showcase.classList.remove('auth-mode');
  const isAdmin = state.user.role === 'admin';
  showcase.classList.toggle('admin-mode', isAdmin);
  updateSide();
  if (isAdmin) { state.navDir = null; renderAdmin(); window.scrollTo(0, 0); return; }
  const dir = state.navDir; state.navDir = null;
  const body = state.user.role === 'vendor' ? viewVendor() : viewCustomer();
  appEl.innerHTML = statusBar() + body + (state.areaPick ? areaSheetHtml() : '');
  const sc = $('.view-scroll', appEl);
  if (sc) {
    sc.classList.remove('enter');
    if (dir && ['forward', 'back', 'up', 'stagger'].includes(dir)) sc.classList.add('m-' + dir);
  }
  if (opts.scrollTop && sc) sc.scrollTop = opts.scrollTop;
  updateCalcPreview();
  window.scrollTo(0, 0);
}

/* ---------- navigation helpers ---------- */
async function openCustomerNav(id) {
  state.areaPick = false;
  if (id === 'bookings') { if (state.view !== 'bookings' && !state.navDir) state.navDir = 'up'; await openBookings(); return; }
  if (id === 'help') { if (state.view !== 'help') state.navDir = 'up'; state.view = 'help'; render(); return; }
  if (state.view !== 'home') state.navDir = 'back';
  state.view = 'home'; render();
}
async function goBack() {
  state.areaPick = false;
  state.navDir = 'back';
  if (state.view === 'list' || state.view === 'search') { state.view = 'home'; render(); return; }
  if (state.view === 'detail') { state.view = 'list'; render(); return; }
  if (state.view === 'select') { state.view = 'detail'; render(); return; }
  if (state.view === 'schedule') { state.view = 'select'; render(); return; }
  if (state.view === 'summary') { state.view = 'schedule'; render(); return; }
  state.view = 'home'; render();
}
async function pickArea(area) {
  const data = await api('/auth/area', { method: 'PATCH', body: { area } });
  state.user.area = data.area; state.areaPick = false;
  if (state.view === 'list' && state.category) { state.listLoading = true; render(); try { await loadVendors(); } finally { state.listLoading = false; state.navDir = 'stagger'; } }
  if (state.view === 'search' && state.searchQ.trim()) await runSearch(state.searchQ);
  render(); toast(`Area badal gaya: ${data.area}`);
}

/* ---------- event wiring ---------- */
function preserveScrollRender() {
  const sc = $('.view-scroll', appEl); const top = sc ? sc.scrollTop : 0;
  render({ scrollTop: top });
}

async function handleAction(action, el, e) {
  const id = Number(el.dataset.id || 0);
  switch (action) {
    case 'logout': await logout(); return;
    case 'back': await goBack(); return;
    case 'close-sheet': state.areaPick = false; render(); return;
    case 'pick-area-open': state.areaPick = true; render(); return;
    case 'open-search': state.view = 'search'; state.searchQ = ''; state.searchResults = null; state.navDir = 'forward'; render(); setTimeout(() => { const i = $('#searchInput'); if (i) i.focus(); }, 30); return;
    case 'go-home': state.navDir = 'back'; state.view = 'home'; render(); return;
    case 'to-select': state.picked = {}; state.problem = ''; state.view = 'select'; state.navDir = 'forward'; render(); return;
    case 'to-schedule':
      if (!pickedItems().length) { toast('Pehle kam se kam ek kaam chunein.'); return; }
      state.date = ymd(addDays(new Date(), 1)); state.time = ((state.meta.time_slots || [])[1]) || '11:00 AM';
      state.view = 'schedule'; state.navDir = 'forward'; render(); return;
    case 'to-summary': state.view = 'summary'; state.navDir = 'forward'; render(); return;
    case 'book-now': await bookNow(); return;
    case 'track-booking': state.navDir = 'forward'; await openBookings(state.booking ? state.booking.id : null); return;
    case 'refresh-bookings': await openBookings(); toast('Bookings refresh ho gayi.'); return;
    case 'approve-quote': await customerBookingAction('approve-quote', id, {}, 'Quote approve ho gaya! Mistri ab aapke liye nikalega.'); return;
    case 'decline-quote': await customerBookingAction('decline-quote', id, {}, 'Quote decline ho gaya. Dukaan Wala naya quote bhej sakta hai.'); return;
    case 'cancel-booking':
      if (!window.confirm('Kya aap ye booking cancel karna chahte hain?')) return;
      await customerBookingAction('cancel', id, {}, 'Booking cancel ho gayi.'); return;
    case 'pay-booking': await customerPay(id); return;
    case 'open-review': state.reviewFor = id; state.reviewRating = 5; state.reviewText = ''; preserveScrollRender(); return;
    case 'submit-review': await submitReview(id); return;
    case 'open-dispute': state.disputeFor = id; state.disputeText = ''; preserveScrollRender(); return;
    case 'submit-dispute': await submitDispute(id); return;
    case 'secure-call': toast(`Secure call lag rahi hai${el.dataset.name ? ' — ' + el.dataset.name : ''}. Number hidden rahega.`); return;
    case 'whatsapp': toast('WhatsApp message bhejne ke liye number hidden rehta hai. Abhi ye feature placeholder hai.'); return;
    case 'help-support': toast('Support: 1800-000-000 (placeholder). Asli system me helpline number yahan aayega.'); return;
    case 'help-safety': toast('Aapka number mistri ko nahi dikhta. Payment kaam poora hone ke baad hoti hai.'); return;
    case 'vendor-refresh': await vendorRefresh(); return;
    case 'vendor-open-booking': state.activeBookingId = id; state.vtab = 'home'; state.navDir = 'back'; render(); return;
    case 'vendor-send-quote': {
      const q = quoteInputs(); if (!q) return;
      await vendorBookingAction('quote', id, q, 'Quote customer ko bhej diya gaya.'); return;
    }
    case 'vendor-accept': {
      const q = quoteInputs(); if (!q) return;
      await vendorBookingAction('accept', id, q, 'Booking accept ho gayi! Customer ko update mil gaya.'); return;
    }
    case 'vendor-reject':
      if (!window.confirm('Ye booking reject karni hai?')) return;
      await vendorBookingAction('reject', id, {}, 'Booking reject kar di gayi.', true); return;
    case 'vendor-withdraw': await vendorBookingAction('withdraw-quote', id, {}, 'Quote wapas liya. Ab naya quote bhej sakte hain.'); return;
    case 'vendor-start': await vendorBookingAction('start', id, {}, 'Status On the Way ho gaya. Customer ko update mil gaya.'); return;
    case 'vendor-complete': await vendorBookingAction('complete', id, {}, 'Kaam poora! Ab customer payment karega ya aap cash/UPI mark karein.'); return;
    case 'vendor-collect': {
      const method = el.dataset.method === 'upi' ? 'upi' : 'cash';
      const b = activeBooking();
      await vendorBookingAction('collect-payment', id, { method }, `Payment mil gaya — ${b ? money(b.total) : ''} (${method === 'upi' ? 'UPI' : 'Cash'}).`);
      return;
    }
    case 'vendor-save-rates': await saveVendorRates(); return;
    case 'vendor-toggle-open': {
      const v = state.vendor || {};
      await api('/vendor/profile', { method: 'PATCH', body: { open: !v.open } });
      await loadVendor(); render(); toast(v.open ? 'Dukaan band kar di. Ab customer ko nahi dikhegi.' : 'Dukaan open ho gayi! Ab customer ko dikhegi.');
      return;
    }
    case 'vendor-calc-payment': {
      const c = calcState();
      const text = `${c.svc.name}: ${c.mins} min × ₹${c.rate}/ghanta = ₹${c.total}`;
      try { if (navigator.clipboard) await navigator.clipboard.writeText(text); toast(`Hisaab copy ho gaya: ${text}`); }
      catch { toast(`Payment hisaab: ${text}`); }
      return;
    }
    case 'admin-verify-user': await adminVerifyUser(el); return;
    case 'admin-resolve-dispute': await adminResolveDispute(id); return;
    case 'admin-save-rules': await adminSaveRules(); return;
    case 'admin-save-price': await adminSavePrice(id); return;
    case 'admin-run-payout': await adminRunPayout(); return;
    case 'admin-export': await adminExport(el.dataset.type); return;
    default: return;
  }
}

function attachEvents() {
  document.addEventListener('click', async (e) => {
    if (e.target.classList && e.target.classList.contains('sheet-mask')) { state.areaPick = false; render(); return; }
    const el = e.target.closest('[data-action],[data-auth-mode],[data-demo-login],[data-reg-role],[data-open-cat],[data-open-shop],[data-range],[data-toggle-service],[data-pick-date],[data-pick-time],[data-review-star],[data-cnav],[data-vtab],[data-admin-tab],[data-admin-users-tab],[data-admin-filter],[data-admin-commission],[data-pick-area],[data-nav]');
    if (!el) return;
    if (state.busy && (el.dataset.action || el.dataset.openShop || el.dataset.openCat)) return;
    try {
      if (el.dataset.authMode) { state.authMode = el.dataset.authMode; state.authError = ''; renderAuth(); return; }
      if (el.dataset.regRole) { state.regRole = el.dataset.regRole; state.authError = ''; renderAuth(); return; }
      if (el.hasAttribute('data-demo-login')) {
        if (state.busy) return; state.busy = true;
        try { await doLogin(el.dataset.phone, el.dataset.pass); } finally { state.busy = false; }
        return;
      }
      if (el.dataset.openCat) {
        if (state.busy) return; state.busy = true;
        try { await openCategory(el.dataset.openCat); } finally { state.busy = false; }
        return;
      }
      if (el.dataset.openShop) {
        if (state.busy) return; state.busy = true;
        try { await openShop(el.dataset.openShop); } finally { state.busy = false; }
        return;
      }
      if (el.dataset.range) {
        if (state.busy) return; state.busy = true;
        try {
          state.range = Number(el.dataset.range); state.listLoading = true; render();
          try { await loadVendors(); } finally { state.listLoading = false; state.navDir = 'stagger'; }
          render();
        } finally { state.busy = false; }
        return;
      }
      if (el.dataset.toggleService) {
        const sid = Number(el.dataset.toggleService);
        if (state.picked[sid]) delete state.picked[sid]; else state.picked[sid] = true;
        preserveScrollRender(); return;
      }
      if (el.dataset.pickDate) { state.date = el.dataset.pickDate; preserveScrollRender(); return; }
      if (el.dataset.pickTime) { state.time = el.dataset.pickTime; preserveScrollRender(); return; }
      if (el.dataset.reviewStar) { state.reviewRating = Number(el.dataset.reviewStar); preserveScrollRender(); return; }
      if (el.dataset.pickArea) {
        if (state.busy) return; state.busy = true;
        try { await pickArea(el.dataset.pickArea); } finally { state.busy = false; }
        return;
      }
      if (el.dataset.nav) { await openCustomerNav(el.dataset.nav); return; }
      if (el.dataset.cnav) { await openCustomerNav(el.dataset.cnav); return; }
      if (el.dataset.vtab) { await openVendorTab(el.dataset.vtab); return; }
      if (el.dataset.adminTab) { await openAdminTab(el.dataset.adminTab); return; }
      if (el.dataset.adminUsersTab) { state.aUsersTab = el.dataset.adminUsersTab; state.aUserQ = ''; await loadAdmin(); render(); return; }
      if (el.dataset.adminFilter) { state.aFilter = el.dataset.adminFilter; refreshAdminContent(); return; }
      if (el.dataset.adminCommission) {
        const inp = $('#commissionInput'); if (inp) { inp.value = el.dataset.adminCommission; updatePricingPreview(); } return;
      }
      const action = el.dataset.action;
      if (!action) return;
      const needsBusy = !['back', 'close-sheet', 'pick-area-open', 'open-search', 'go-home', 'secure-call', 'whatsapp', 'help-support', 'help-safety', 'to-select', 'open-review', 'open-dispute'];
      if (needsBusy) { if (state.busy) return; state.busy = true; }
      try { await handleAction(action, el, e); } finally { if (needsBusy) state.busy = false; }
    } catch (err) {
      if (!err.handled) toast(err.message || 'Kuch galat hua. Dobara koshish karein.');
    }
  });

  document.addEventListener('submit', async (e) => {
    const form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    e.preventDefault();
    if (form.id === 'loginForm') {
      if (state.busy) return; state.busy = true;
      try { await doLogin(state.loginPhone, state.loginPass); } finally { state.busy = false; }
      return;
    }
    if (form.id === 'registerForm') {
      if (state.busy) return; state.busy = true;
      try { await doRegister(); } finally { state.busy = false; }
      return;
    }
    const kind = form.dataset.admSearch;
    if (kind) {
      const input = form.querySelector('input');
      const q = input ? input.value.trim() : '';
      if (kind === 'users') state.aUserQ = q; else if (kind === 'bookings') state.aBookingQ = q; else if (kind === 'services') state.aSvcQ = q;
      refreshAdminContent();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.dataset.authField === 'loginPhone') { state.loginPhone = t.value.replace(/[^\d]/g, '').slice(0, 10); if (t.value !== state.loginPhone) t.value = state.loginPhone; return; }
    if (t.dataset.authField === 'loginPass') { state.loginPass = t.value; return; }
    if (t.dataset.regField) { state.reg[t.dataset.regField] = t.value; return; }
    if (t.id === 'problemInput') { state.problem = t.value; return; }
    if (t.id === 'reviewText') { state.reviewText = t.value; return; }
    if (t.id === 'disputeSubject') { state.disputeText = t.value; return; }
    if (t.id === 'searchInput') {
      state.searchQ = t.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { if (state.view === 'search') runSearch(state.searchQ); }, 220);
      return;
    }
    if (t.id === 'calcMins' || t.id === 'calcService' || t.dataset.rateId) { updateCalcPreview(); return; }
    if (t.id === 'commissionInput' || t.id === 'feeInput') { updatePricingPreview(); return; }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t) return;
    if (t.dataset.regField) state.reg[t.dataset.regField] = t.value;
    if (t.id === 'calcService' || t.id === 'calcMins' || t.dataset.rateId) updateCalcPreview();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('[data-open-shop]')) { e.preventDefault(); e.target.click(); }
  });
}

boot();
