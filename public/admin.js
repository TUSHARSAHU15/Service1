/* ============ Apna Mistri — Admin panel (front-end) ============ */
const ADMIN_STATUS = {
  new: { l: 'New', c: 'new' }, quoted: { l: 'Quote Sent', c: 'new' }, accepted: { l: 'Accepted', c: 'accepted' },
  on_the_way: { l: 'On the Way', c: 'inprogress' }, payment_pending: { l: 'Payment Baki', c: 'inprogress' },
  completed: { l: 'Completed', c: 'completed' }, rejected: { l: 'Rejected', c: 'new' }, cancelled: { l: 'Cancelled', c: 'new' }
};
const CAT_COLORS = { bike: '#e97b1e', electrician: '#2f8f46', plumber: '#2584ab', washing: '#e9a23b', krishi: '#4c9a3f' };
const ADMIN_TABS = [
  ['overview', 'grid', 'Overview', 'Dashboard'],
  ['users', 'user', 'Manage Users', 'Users'],
  ['bookings', 'calendar', 'Bookings', 'Bookings'],
  ['pricing', 'sliders', 'Pricing & Payout', 'Pricing & Payout'],
  ['reports', 'chart', 'Reports', 'Analytics & Reports']
];
const ADMIN_SUBS = {
  overview: 'Bhilai region ka live snapshot — bookings, revenue aur partners',
  users: 'Customers aur Dukaan Wala partners ko verify karein',
  bookings: 'Sab bookings, live status aur disputes ek jagah',
  pricing: 'Commission, platform fee, service rates aur vendor payouts control karein',
  reports: 'Category mix, top services aur real CSV reports download karein'
};

async function loadAdmin() {
  const tab = state.atab;
  if (tab === 'overview') {
    state.adminDash = await api('/admin/dashboard');
  } else if (tab === 'users') {
    const [c, v] = await Promise.all([api('/admin/users?type=customers'), api('/admin/users?type=vendors')]);
    state.adminUsers = { customers: c.users, vendors: v.users };
  } else if (tab === 'bookings') {
    const [b, d] = await Promise.all([api('/admin/bookings?status=all'), api('/admin/disputes')]);
    state.adminBookings = b.bookings; state.adminDisputes = d.disputes;
  } else if (tab === 'pricing') {
    const [s, sv, po] = await Promise.all([api('/admin/settings'), api('/admin/services'), api('/admin/payouts')]);
    state.adminSettings = s.settings; state.adminServices = sv.services; state.adminPayouts = po;
  } else if (tab === 'reports') {
    state.adminReports = await api('/admin/reports');
  }
}

async function openAdminTab(tab) {
  if (state.busy) return;
  state.busy = true;
  try { state.atab = tab; render(); await loadAdmin(); render(); }
  finally { state.busy = false; }
}

function refreshAdminContent() {
  const c = $('#adminStage .adm-content');
  if (c) { c.innerHTML = adminTabContent(); c.scrollTop = 0; }
}

function adminTabContent() {
  if (state.atab === 'users') return adminUsersHtml();
  if (state.atab === 'bookings') return adminBookingsHtml();
  if (state.atab === 'pricing') return adminPricingHtml();
  if (state.atab === 'reports') return adminReportsHtml();
  return adminOverviewHtml();
}

function renderAdmin() {
  const stage = $('#adminStage');
  if (!stage || !state.user || state.user.role !== 'admin') return;
  const cur = ADMIN_TABS.find(t => t[0] === state.atab) || ADMIN_TABS[0];
  const intro = !!state.adminIntro; state.adminIntro = false;
  stage.innerHTML = `<div class="adm-shell${intro ? ' intro' : ''}">
    <aside class="adm-side">
      <div class="adm-logo"><span class="adm-logo-ic">${ic('wrench')}</span><div><b>APNA MISTRI</b><small>Admin App • v1.0</small></div></div>
      <div class="adm-region">${ic('pin')} Bhilai • Chhattisgarh</div>
      <nav class="adm-nav">${ADMIN_TABS.map(t => `<button class="adm-nav-btn ${state.atab === t[0] ? 'active' : ''}" data-admin-tab="${t[0]}" type="button">${ic(t[1])}<span>${t[2]}</span></button>`).join('')}</nav>
      <div class="adm-side-foot"><div class="adm-side-card"><b>3 Apps • Ek Platform</b><span>Customer • Dukaan Wala • Admin — sab ek hi database se juda hai.</span></div><small>Apna Mistri © 2026</small></div>
    </aside>
    <main class="adm-main">
      <header class="adm-top">
        <div><h1>${cur[3]}</h1><p>${ADMIN_SUBS[state.atab] || ADMIN_SUBS.overview}</p></div>
        <div class="adm-top-right"><span class="adm-date">${ic('calendar')} ${fmtDate(new Date())}</span><button class="adm-btn ghost" data-action="logout" type="button">Logout</button><span class="avatar orange">${esc(initials(state.user.name))}</span></div>
      </header>
      <div class="adm-content">${adminTabContent()}</div>
    </main>
  </div>`;
  updatePricingPreview();
}

/* ---------- Overview ---------- */
function adminOverviewHtml() {
  const d = state.adminDash;
  if (!d) return `<div class="adm-empty">Dashboard load ho raha hai…</div>`;
  const s = d.stats;
  const series = d.series || [];
  const wmax = Math.max(...series.map(w => w.value), 1);
  const bars = series.map((w, i) => `<div class="adm-bar-col ${i === series.length - 1 ? 'today' : ''}"><span class="adm-bar-val">${i === series.length - 1 ? '₹' + Number(w.value).toLocaleString('en-IN') : (w.value > 0 ? '₹' + Math.round(w.value) : '')}</span><div class="adm-bar-track"><i style="height:${w.value > 0 ? Math.max(8, Math.round(w.value / wmax * 100)) : 4}%"></i></div><span class="adm-bar-label">${w.label}</span></div>`).join('');
  const mix = d.category_mix || [];
  const mmax = Math.max(1, ...mix.map(c => c.bookings));
  const mixHtml = mix.length ? mix.map(c => `<div class="adm-cat-row"><span class="adm-cat-name">${c.name === 'Washing Machine' ? 'Washing' : c.name.replace('Krishi Seva', 'Krishi').replace('Electrician', 'Bijli').replace('Plumber', 'Plumber').replace('Bike Repair', 'Bike')}</span><div class="adm-cat-track"><i style="width:${Math.max(10, Math.round(c.bookings / mmax * 100))}%;background:${CAT_COLORS[c.category] || '#e97b1e'}"></i></div><b>${c.bookings}</b></div>`).join('') : `<div class="adm-empty">Abhi koi booking nahi.</div>`;
  const recent = (d.recent || []).map(b => {
    const live = isRecent(b.created_at, 20);
    const st = ADMIN_STATUS[b.status] || ADMIN_STATUS.new;
    return `<div class="adm-brow ${live ? 'live' : ''}">
      <div class="adm-bmain"><b>#${esc(b.code)} ${live ? '<span class="adm-live">LIVE</span>' : ''}</b><small>${esc(b.customer ? b.customer.name : 'Customer')} • ${b.items.map(i => esc(i.name)).join(' + ')}</small></div>
      <div class="adm-bvendor">${esc(b.vendor ? b.vendor.shop_name : '')}</div>
      <b class="adm-bamt">${money(b.total)}</b>
      <span class="status-pill ${st.c}">${st.l}</span>
    </div>`;
  }).join('') || `<div class="adm-empty">Koi booking nahi.</div>`;
  const pending = d.pending_vendors || [];
  const pendingRows = pending.length ? pending.slice(0, 4).map(p => `<div class="adm-vrow"><span class="avatar plain">${esc(initials(p.shop_name))}</span><div class="adm-vmeta"><b>${esc(p.shop_name)}</b><small>${esc(p.category_name)} • ${esc(p.area)} • ${esc(p.owner_name)}</small></div><button class="adm-mini-btn" data-action="admin-verify-user" data-type="vendors" data-id="${p.id}" data-verified="1" type="button">Verify</button></div>`).join('') : `<div class="adm-empty">Sab partners verified hain.</div>`;
  const disputes = d.open_disputes_list || [];
  const disputesCard = disputes.length ? `<div class="adm-card">
      <div class="adm-card-head"><div><h3>Open Disputes</h3><small>Customer complaints jinhe resolve karna hai</small></div><button class="adm-link" data-admin-tab="bookings" type="button">Bookings →</button></div>
      ${disputes.slice(0, 3).map(x => `<div class="adm-dispute"><span class="adm-d-ic">${ic('help')}</span><div class="adm-dtext"><b>${esc(x.code)} • ${esc(x.raised_by_name)}</b><small>${esc(x.subject)}</small></div></div>`).join('')}
    </div>` : '';
  return `<div class="adm-stats">
      <div class="adm-stat"><span class="adm-stat-ic orange">${ic('calendar')}</span><div><small>Total Bookings</small><b>${s.total_bookings}</b><em>${s.completed_jobs} paid jobs • ${s.open_disputes} open disputes</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic green">${ic('wallet')}</span><div><small>Booking Value (GMV)</small><b>${money(s.gmv)}</b><em>Bhilai region • live database</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic blue">${ic('chart')}</span><div><small>Commission (${d.settings.commission_pct}%)</small><b>${money(s.commission)}</b><em>Paid bookings se kamai</em></div></div>
      <div class="adm-stat"><span class="adm-stat-ic navy">${ic('shield')}</span><div><small>Verified Partners</small><b>${s.verified_partners}<span>/${s.verified_partners + s.pending_partners}</span></b><em>${s.pending_partners} verification pending</em></div></div>
    </div>
    <div class="adm-grid">
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Booking Value — is hafte</h3><small>Pichhle 7 din ki daily booking value (₹)</small></div><span class="adm-badge green">Live</span></div>
          <div class="adm-bars">${bars}</div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Category Mix</h3><small>Valid bookings ka category hisaab</small></div><span class="adm-badge">${s.total_bookings} total</span></div>
          ${mixHtml}
        </div>
      </div>
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Recent Bookings</h3><small>Customer app se aayi latest bookings</small></div><button class="adm-link" data-admin-tab="bookings" type="button">Sab dekhein →</button></div>
          <div class="adm-blist">${recent}</div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Partner Verification</h3><small>Pending Dukaan Wala profiles</small></div><button class="adm-link" data-admin-tab="users" type="button">Users →</button></div>
          ${pendingRows}
        </div>
        ${disputesCard}
      </div>
    </div>`;
}

/* ---------- Users ---------- */
function adminUsersHtml() {
  const isCust = state.aUsersTab === 'customers';
  const custs = state.adminUsers.customers || [];
  const vendors = state.adminUsers.vendors || [];
  const q = state.aUserQ.trim().toLowerCase();
  const tabs = `<div class="adm-tabs">
    <button class="adm-tab ${isCust ? 'active' : ''}" data-admin-users-tab="customers" type="button">${ic('user')} Customers (${custs.length})</button>
    <button class="adm-tab ${!isCust ? 'active' : ''}" data-admin-users-tab="vendors" type="button">${ic('store')} Dukaan Wala (${vendors.length})</button>
  </div>`;
  const search = `<form class="adm-search-row" data-adm-search="users"><div class="adm-search">${ic('search')}<input type="text" maxlength="50" placeholder="Naam, phone ya area se dhoondein…" value="${esc(state.aUserQ)}"></div><button class="adm-btn ghost" type="submit">Search</button></form>`;
  let rows = '';
  if (isCust) {
    const list = custs.filter(u => !q || `${u.name} ${u.phone} ${u.area}`.toLowerCase().includes(q));
    rows = list.length ? list.map(u => `<tr>
      <td><div class="adm-user"><span class="avatar plain">${esc(initials(u.name))}</span><div><b>${esc(u.name)}</b><small>${esc(u.area)}</small></div></div></td>
      <td>+91 ${esc(u.phone)}<small>Joined ${fmtDate(u.created_at)}</small></td>
      <td><b>${u.bookings}</b> bookings<small>${money(u.spent)} paid</small></td>
      <td><span class="adm-pill ${u.verified ? 'ok' : 'wait'}">${u.verified ? 'Verified' : 'Pending'}</span></td>
      <td><button class="adm-mini-btn ${u.verified ? 'ghost' : ''}" data-action="admin-verify-user" data-type="customers" data-id="${u.id}" data-verified="${u.verified ? '0' : '1'}" type="button">${u.verified ? 'Unverify' : 'Verify'}</button></td>
    </tr>`).join('') : `<tr><td colspan="5" class="adm-empty">Is search me koi customer nahi mila.</td></tr>`;
  } else {
    const list = vendors.filter(v => !q || `${v.shop_name} ${v.owner_name} ${v.phone} ${v.area} ${v.category_name}`.toLowerCase().includes(q));
    rows = list.length ? list.map(v => `<tr>
      <td><div class="adm-user"><span class="avatar plain">${esc(initials(v.shop_name))}</span><div><b>${esc(v.shop_name)}</b><small>${esc(v.owner_name)} • ${esc(v.category_name)}</small></div></div></td>
      <td>+91 ${esc(v.phone)}<small>${esc(v.area)} • joined ${fmtDate(v.created_at)}</small></td>
      <td><b>${v.jobs}</b> jobs<small>${v.rating_count ? v.rating + ' ★ (' + v.rating_count + ')' : 'Nayi dukaan'} • ${money(v.pending_payout)} payout pending</small></td>
      <td><span class="adm-pill ${v.verified ? 'ok' : 'wait'}">${v.verified ? 'Verified' : 'Pending'}</span>${v.verified ? `<small>${v.open ? 'Open' : 'Closed'}</small>` : ''}</td>
      <td><button class="adm-mini-btn ${v.verified ? 'ghost' : ''}" data-action="admin-verify-user" data-type="vendors" data-id="${v.id}" data-verified="${v.verified ? '0' : '1'}" type="button">${v.verified ? 'Unverify' : 'Verify'}</button></td>
    </tr>`).join('') : `<tr><td colspan="5" class="adm-empty">Is search me koi Dukaan Wala nahi mila.</td></tr>`;
  }
  return `<div class="adm-crumb">${ic('shield')} Admin App • Apna Mistri Platform v1.0</div>${tabs}${search}
    <div class="adm-card adm-table-card"><div class="adm-table-wrap"><table class="adm-table">
      <thead><tr><th>${isCust ? 'Customer' : 'Dukaan Wala'}</th><th>Contact</th><th>${isCust ? 'Bookings / Spend' : 'Jobs / Payout'}</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div></div>
    <div class="adm-hint">${ic('shield')} Verified Dukaan Wala ko customer app me “Verified Partner” badge milta hai aur wahi booking le sakte hain. Pending partners customer list me nahi dikhte. “Unverify” karne par dukaan turant list se hat jati hai.</div>`;
}

/* ---------- Bookings & disputes ---------- */
function adminBookingsHtml() {
  const all = state.adminBookings || [];
  const counts = {
    all: all.length,
    new: all.filter(b => ['new', 'quoted'].includes(b.status)).length,
    accepted: all.filter(b => b.status === 'accepted').length,
    on_the_way: all.filter(b => b.status === 'on_the_way').length,
    payment_pending: all.filter(b => b.status === 'payment_pending').length,
    completed: all.filter(b => b.status === 'completed').length
  };
  const filters = [['all', 'All'], ['new', 'New'], ['accepted', 'Accepted'], ['on_the_way', 'On the Way'], ['payment_pending', 'Payment Baki'], ['completed', 'Completed']];
  const f = state.aFilter || 'all';
  const q = state.aBookingQ.trim().toLowerCase();
  let list = all;
  if (f !== 'all') list = f === 'new' ? list.filter(b => ['new', 'quoted'].includes(b.status)) : list.filter(b => b.status === f);
  if (q) list = list.filter(b => `${b.code} ${b.customer ? b.customer.name : ''} ${b.vendor ? b.vendor.shop_name : ''} ${b.category_name} ${b.items.map(i => i.name).join(' ')}`.toLowerCase().includes(q));
  const tabs = `<div class="adm-filter-row">${filters.map(x => `<button class="adm-filter ${f === x[0] ? 'active' : ''}" data-admin-filter="${x[0]}" type="button">${x[1]}<span>${counts[x[0]]}</span></button>`).join('')}</div>`;
  const search = `<form class="adm-search-row" data-adm-search="bookings"><div class="adm-search">${ic('search')}<input type="text" maxlength="50" placeholder="Booking code, customer, dukaan ya kaam se dhoondein…" value="${esc(state.aBookingQ)}"></div><button class="adm-btn ghost" type="submit">Search</button></form>`;
  const rows = list.length ? list.map(b => {
    const st = ADMIN_STATUS[b.status] || ADMIN_STATUS.new;
    const live = isRecent(b.created_at, 20);
    return `<tr class="${live ? 'live-row' : ''}">
      <td><b>#${esc(b.code)}</b> ${live ? '<span class="adm-live">LIVE</span>' : ''}<small>${fmtDate(b.date)} • ${esc(b.time)}</small></td>
      <td><b>${esc(b.customer ? b.customer.name : '')}</b><small>${esc(b.customer ? b.customer.area : '')} • ${esc(b.created_at ? relTime(b.created_at) : '')}</small></td>
      <td><b>${esc(b.vendor ? b.vendor.shop_name : '')}</b><small>${esc(b.category_name)}</small></td>
      <td>${b.items.map(i => `${esc(i.name)}${i.qty > 1 ? ' × ' + i.qty : ''}`).join(' + ')}</td>
      <td><b>${money(b.total)}</b><small>Fee ${money(b.platform_fee)} • Comm ${money(b.commission_amount)} (${b.commission_pct}%)</small></td>
      <td><span class="status-pill ${st.c}">${st.l}</span><small>${b.payment_status === 'paid' ? 'Paid • ' + esc(b.payment_method || 'upi') : 'Unpaid'}</small></td>
    </tr>`;
  }).join('') : `<tr><td colspan="6" class="adm-empty">Is filter me koi booking nahi.</td></tr>`;
  const disputes = state.adminDisputes || [];
  const openCount = disputes.filter(d => d.status === 'open').length;
  const disputeRows = disputes.length ? disputes.map(d => {
    const done = d.status === 'resolved';
    return `<div class="adm-dispute ${done ? 'done' : ''}">
      <span class="adm-d-ic">${ic(done ? 'check' : 'help')}</span>
      <div class="adm-dtext"><b>${esc(d.code)} • ${esc(d.raised_by_name)} (${esc(d.raised_by_role)})</b><small>${esc(d.subject)}${d.booking_code ? ' • Booking #' + esc(d.booking_code) : ''}${done && d.resolution ? ' • Resolution: ' + esc(d.resolution) : ''}</small></div>
      <button class="adm-mini-btn ${done ? 'ghost' : ''}" data-action="admin-resolve-dispute" data-id="${d.id}" type="button" ${done ? 'disabled' : ''}>${done ? 'Resolved' : 'Resolve'}</button>
    </div>`;
  }).join('') : `<div class="adm-empty">Koi dispute nahi.</div>`;
  return `<div class="adm-crumb">${ic('shield')} Admin App • Apna Mistri Platform v1.0</div>${tabs}${search}
    <div class="adm-card adm-table-card"><div class="adm-table-wrap"><table class="adm-table">
      <thead><tr><th>Booking</th><th>Customer</th><th>Dukaan Wala</th><th>Service</th><th>Amount</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div></div>
    <div class="adm-card adm-disputes">
      <div class="adm-card-head"><div><h3>Disputes & Support</h3><small>Customer ya vendor ki complaint — resolution likhne par resolved ho jati hai</small></div><span class="adm-badge orange">${openCount} open</span></div>
      ${disputeRows}
    </div>`;
}

/* ---------- Pricing & Payout ---------- */
function updatePricingPreview() {
  const cEl = $('#commissionInput'), fEl = $('#feeInput'), line = $('#admPreviewLine');
  if (!cEl || !fEl || !line) return;
  const c = Math.max(0, Math.min(50, Number(cEl.value) || 0));
  const fee = Math.max(0, Number(fEl.value) || 0);
  const preview = Math.round(1000 * c / 100);
  line.textContent = `₹1,000 ki service par: commission ${money(preview)} → vendor payout ${money(1000 - preview)}. Customer ke bill me platform fee ${money(fee)} add hoti hai.`;
}

function adminPricingHtml() {
  const s = state.adminSettings || { commission_pct: 0, platform_fee: 0 };
  const po = state.adminPayouts;
  if (!po) return `<div class="adm-empty">Pricing data load ho raha hai…</div>`;
  const q = state.aSvcQ.trim().toLowerCase();
  const services = (state.adminServices || []).filter(x => !q || `${x.name} ${x.shop_name} ${x.category_name}`.toLowerCase().includes(q));
  const priceRows = services.length ? services.map(x => `<div class="adm-price-row">
      <div class="adm-price-main"><b>${esc(x.name)}</b><small>${esc(x.shop_name)} • ${esc(x.category_name)}${x.verified ? '' : ' • Pending'} • ${esc(x.name_hi || '')}</small></div>
      <div class="adm-price-ctl">
        <label class="adm-price-field"><span>₹</span><input id="aprice_${x.id}" type="number" min="0" max="1000000" value="${x.price}" aria-label="${esc(x.name)} price"><em>${esc(UNIT_LABEL[x.unit] || '/kaam')}</em></label>
        <button class="adm-mini-btn" data-action="admin-save-price" data-id="${x.id}" type="button">Save</button>
      </div>
    </div>`).join('') : `<div class="adm-empty">Is search me koi service nahi mili.</div>`;
  const sum = po.summary;
  const pendingList = (po.payouts || []).filter(p => p.status === 'pending').slice(0, 4).map(p => `<div class="adm-pay-item"><div><b>${esc(p.shop_name)}</b><small>#${esc(p.booking_code)} • ${esc(p.category_name)} • ${fmtDate(p.created_at)}</small></div><span class="amt">${money(p.amount)}</span></div>`).join('');
  return `<div class="adm-crumb">${ic('shield')} Admin App • Apna Mistri Platform v1.0</div>
    <div class="adm-grid pricing">
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Commission & Pricing Rules</h3><small>Nayi bookings par turant lagu hoga</small></div><span class="adm-badge">Live</span></div>
          <div class="adm-comm-row"><label for="commissionInput">Platform commission (vendor payout se)</label><div class="adm-comm-field"><input id="commissionInput" type="number" min="0" max="50" step="1" value="${s.commission_pct}" aria-label="Commission percent"><span>%</span></div></div>
          <div class="adm-comm-chips">${[5, 10, 15].map(v => `<button class="adm-chip ${Number(s.commission_pct) === v ? 'active' : ''}" data-admin-commission="${v}" type="button">${v}%</button>`).join('')}<span>Nayi booking ke payment par commission lagega</span></div>
          <div class="adm-fee-row"><label for="feeInput">Customer platform fee</label><div class="adm-fee-field"><span>₹</span><input id="feeInput" type="number" min="0" max="5000" step="5" value="${s.platform_fee}" aria-label="Platform fee"></div></div>
          <p class="adm-preview-line" id="admPreviewLine"></p>
          <div class="adm-rule-note">${ic('shield')} Commission booking ke time ke rate par tay hota hai. Purani bookings par unka rate hi lagu rehta hai. Platform fee customer ke bill me judta hai.</div>
          <button class="adm-btn orange" data-action="admin-save-rules" type="button">${ic('check')} Rules Save Karein</button>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Service Price Control</h3><small>Rate badalne par customer app me turant update hoga</small></div><span class="adm-badge">${state.adminServices.length} services</span></div>
          <form class="adm-search-row" data-adm-search="services"><div class="adm-search">${ic('search')}<input type="text" maxlength="50" placeholder="Service ya dukaan se dhoondein…" value="${esc(state.aSvcQ)}"></div><button class="adm-btn ghost" type="submit">Search</button></form>
          <div class="adm-price-list adm-scroll">${priceRows}</div>
        </div>
      </div>
      <div class="adm-col">
        <div class="adm-card payout-card">
          <div class="adm-card-head"><div><h3>Payout Summary</h3><small>Paid bookings ka vendor payout hisaab</small></div><span class="adm-badge ${sum.pending_count === 0 ? 'green' : 'orange'}">${sum.pending_count === 0 ? 'All clear' : 'Pending'}</span></div>
          <div class="adm-pay-big"><small>Vendor payout (ready)</small><b>${money(sum.pending_amount)}</b><span>${sum.pending_count} pending payout${sum.pending_count === 1 ? '' : 's'} • total paid ${money(sum.paid_amount)}</span></div>
          <div class="adm-pay-rows">
            <div><span>Platform commission (all paid jobs)</span><b>${money(sum.commission_total)}</b></div>
            <div><span>Payouts processed (${sum.paid_count})</span><b>${money(sum.paid_amount)}</b></div>
            <div><span>Pending payouts (${sum.pending_count})</span><b>${money(sum.pending_amount)}</b></div>
          </div>
          ${pendingList ? `<div class="adm-pay-list">${pendingList}</div>` : `<div class="adm-empty">Koi pending payout nahi.</div>`}
          <div style="height:9px"></div>
          <button class="adm-btn ${sum.pending_count ? 'green' : 'ghost'}" data-action="admin-run-payout" type="button" ${sum.pending_count ? '' : 'disabled'}>${ic(sum.pending_count ? 'send' : 'check')} ${sum.pending_count ? 'Payouts Process Karein' : 'Sab payouts ho gaye'}</button>
          <p class="adm-pay-note">Demo settlement — real app me UPI/NEFT settlement payment gateway se hota hai. Process karte hi vendor ke Earnings tab me status “Paid” ho jata hai.</p>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Payout Rule</h3><small>Vendor earnings ka formula</small></div></div>
          <div class="adm-formula"><span>Customer payment</span><i>−</i><span>Platform commission</span><i>=</i><b>Vendor payout</b></div>
          <div class="adm-hint" style="margin:0">${ic('help')} Dispute hone par payout roka ja sakta hai. Admin panel se booking status aur disputes dono track hote hain.</div>
        </div>
      </div>
    </div>`;
}

/* ---------- Reports ---------- */
function adminReportsHtml() {
  const r = state.adminReports;
  if (!r) return `<div class="adm-empty">Reports load ho rahi hain…</div>`;
  const t = r.totals;
  const mix = r.category_mix || [];
  const mmax = Math.max(1, ...mix.map(c => c.bookings));
  const mixRows = mix.length ? mix.map(c => `<div class="adm-cat-row"><span class="adm-cat-name">${esc(c.name.replace('Washing Machine', 'Washing').replace('Bike Repair', 'Bike').replace('Krishi Seva', 'Krishi').replace('Electrician', 'Bijli'))}</span><div class="adm-cat-track"><i style="width:${Math.max(10, Math.round(c.bookings / mmax * 100))}%;background:${CAT_COLORS[c.category] || '#e97b1e'}"></i></div><b>${c.bookings} • ${money(c.value)}</b></div>`).join('') : `<div class="adm-empty">Abhi koi booking nahi.</div>`;
  const topSvc = r.top_services || [];
  const smax = Math.max(1, ...topSvc.map(x => x.value));
  const topRows = topSvc.length ? topSvc.map(x => `<div class="adm-cat-row"><span class="adm-cat-name wide">${esc(x.name)}</span><div class="adm-cat-track"><i style="width:${Math.max(10, Math.round(x.value / smax * 100))}%;background:linear-gradient(90deg,#2b8a4b,#74bb61)"></i></div><b>${money(x.value)}</b></div>`).join('') : `<div class="adm-empty">Koi service data nahi.</div>`;
  const partners = r.top_partners || [];
  const partnerRows = partners.length ? partners.map(p => `<div class="adm-vrow"><span class="avatar plain">${esc(initials(p.shop_name))}</span><div class="adm-vmeta"><b>${esc(p.shop_name)}</b><small>${p.jobs} jobs • ${p.rating ? p.rating + ' ★' : 'New'}</small></div><b class="adm-bamt">${money(p.value)}</b></div>`).join('') : `<div class="adm-empty">Koi partner data nahi.</div>`;
  const exportBtn = (type, iconName, title, sub) => `<button class="adm-report-btn" data-action="admin-export" data-type="${type}" type="button"><span>${ic(iconName)}</span><div><b>${title}</b><small>${sub}</small></div>${ic('download')}</button>`;
  return `<div class="adm-crumb">${ic('shield')} Admin App • Apna Mistri Platform v1.0</div>
    <div class="adm-grid">
      <div class="adm-col">
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Bookings by Category</h3><small>Bookings aur booking value</small></div><button class="adm-link" data-admin-tab="bookings" type="button">Bookings →</button></div>
          ${mixRows}
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Top Services by Value</h3><small>Booking value ke hisaab se</small></div></div>
          <div class="adm-cat-list">${topRows}</div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Top Dukaan Wala</h3><small>Jobs aur booking value</small></div></div>
          ${partnerRows}
        </div>
      </div>
      <div class="adm-col">
        <div class="adm-card report-hero">
          <small>Platform report — live data</small>
          <div class="report-big">${money(t.gmv)}</div>
          <p>Booking value • ${t.bookings} valid bookings • ${t.paid_jobs} paid jobs • avg ticket ${money(t.avg_ticket)}</p>
          <div class="report-split">
            <div><span>Commission earned</span><b>${money(t.commission)}</b></div>
            <div><span>Pending vendor payout</span><b>${money(t.payout_pending)}</b></div>
            <div><span>UPI payments</span><b>${t.upi_jobs} jobs</b></div>
            <div><span>Cash payments</span><b>${t.cash_jobs} jobs</b></div>
          </div>
        </div>
        <div class="adm-card">
          <div class="adm-card-head"><div><h3>Reports Download</h3><small>Real CSV files — abhi ke database se</small></div></div>
          ${exportBtn('bookings', 'file', 'Bookings Report', 'CSV • Saari bookings, amount, commission')}
          ${exportBtn('payouts', 'wallet', 'Payout Report', 'CSV • Vendor payout + commission')}
          ${exportBtn('analytics', 'chart', 'Analytics Summary', 'CSV • GMV, category, top services')}
          <p class="adm-report-note">Download button dabane par CSV file aapke computer me save hogi. Excel me seedha khulti hai.</p>
        </div>
      </div>
    </div>`;
}

/* ---------- Admin actions ---------- */
async function adminVerifyUser(el) {
  const type = el.dataset.type;
  const id = Number(el.dataset.id);
  const want = el.dataset.verified === '1';
  if (!want && !window.confirm(type === 'vendors' ? 'Verification hatane par ye dukaan customer list se hat jayegi. Aage badhein?' : 'Customer ka verification hata dein?')) return;
  await api(`/admin/users/${type}/${id}/verify`, { method: 'PATCH', body: { verified: want } });
  await loadAdmin(); render();
  toast(want ? (type === 'vendors' ? 'Dukaan Wala verify ho gaya! Ab customer app me dikhega (agar dukaan open hai).' : 'Customer verify ho gaya.') : 'Verification hata di gayi.');
}
async function adminResolveDispute(id) {
  const text = window.prompt('Resolution likhein (record me save hoga):');
  if (text === null) return;
  if (text.trim().length < 2) { toast('Resolution likhein.'); return; }
  await api(`/admin/disputes/${id}/resolve`, { method: 'POST', body: { resolution: text.trim() } });
  await loadAdmin(); render(); toast('Dispute resolve ho gaya.');
}
async function adminSaveRules() {
  const cEl = $('#commissionInput'), fEl = $('#feeInput');
  if (!cEl || !fEl) return;
  const commission_pct = Number(cEl.value), platform_fee = Number(fEl.value);
  if (!Number.isFinite(commission_pct) || commission_pct < 0 || commission_pct > 50) { toast('Commission 0 se 50% ke beech rakhein.'); return; }
  if (!Number.isFinite(platform_fee) || platform_fee < 0 || platform_fee > 5000) { toast('Platform fee 0 se 5000 ke beech rakhein.'); return; }
  await api('/admin/settings', { method: 'PUT', body: { commission_pct, platform_fee } });
  await loadAdmin(); render(); toast(`Rules save ho gaye — commission ${commission_pct}%, platform fee ${money(platform_fee)}. Nayi bookings par lagu.`);
}
async function adminSavePrice(id) {
  const inp = $('#aprice_' + id);
  if (!inp) return;
  const price = Number(inp.value);
  if (!Number.isFinite(price) || price < 0 || price > 1000000) { toast('Sahi price likhein.'); return; }
  await api('/admin/services/' + id, { method: 'PATCH', body: { price } });
  await loadAdmin(); render(); toast('Service price update ho gayi. Customer app me naya rate dikhega.');
}
async function adminRunPayout() {
  const res = await api('/admin/payouts/run', { method: 'POST', body: {} });
  await loadAdmin(); render();
  toast(res.count ? `${res.message} — ${res.count} payout, ${money(res.amount)}.` : res.message);
}
async function adminExport(type) {
  const names = { bookings: 'apna-mistri-bookings.csv', payouts: 'apna-mistri-payouts.csv', analytics: 'apna-mistri-analytics.csv' };
  const res = await fetch('/api/admin/export/' + type, { credentials: 'same-origin' });
  if (!res.ok) { let msg = 'Export download nahi hua.'; try { const j = await res.json(); if (j.error) msg = j.error; } catch { /* ignore */ } throw new Error(msg); }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = names[type] || 'apna-mistri-export.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast(`${a.download} download ho gayi.`);
}
