// Functional smoke test for the three-app demo (uses installed Playwright + system Chrome).
// Run: PW_CORE=<path-to-playwright-core> node tools/smoke-test.js <outDir> [url]
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.PW_CORE || 'playwright-core');

(async () => {
  const outDir = path.resolve(process.argv[2] || path.join(process.cwd(), 'shots'));
  const url = process.argv[3] || 'file:///' + path.join(process.cwd(), 'apna-mistri-demo.html').replace(/\\/g, '/');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--force-device-scale-factor=1', '--hide-scrollbars'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const results = {};
  const shot = name => page.screenshot({ path: path.join(outDir, name + '.jpg'), type: 'jpeg', quality: 86 });
  const S = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__AM.state)));

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(400);

  // Customer books Puncture + Full Service
  await page.click('[data-open-cat="Bike"]');
  await page.click('[data-open-shop="rahul"]');
  await page.click('[data-action="open-select"]');
  await page.click('[data-toggle-service="puncture"]');
  await page.click('[data-toggle-service="fullservice"]');
  await page.fill('#problemInput', 'Puncture + full service');
  await page.click('[data-action="to-schedule"]');
  await page.click('[data-pick-date="19"]');
  await page.click('[data-pick-time="11:00 AM"]');
  await page.click('[data-action="to-summary"]');
  results.summaryEta = await page.locator('.sum-eta').innerText();
  await shot('05-summary');
  await page.click('[data-action="book-now"]');
  await page.click('[data-action="track-booking"]');
  let s = await S();
  results.afterBooking = { status: s.booking && s.booking.status, total: s.booking && s.booking.total, eta: s.booking && s.booking.eta, timeline: await page.locator('.tl-step').allInnerTexts() };

  // Vendor sees new booking, sends a custom quote
  await page.click('#roleBtn');
  await shot('06-vendor-new');
  await page.fill('#quoteAmount', '320');
  await page.fill('#quoteMins', '50');
  await page.fill('#partnerMsg', 'Aapka kaam 50 minute me ho jayega');
  await page.click('[data-action="send-quote"]');
  s = await S();
  results.quoteSent = { status: s.booking.status, quote: s.booking.quote };
  await shot('07-vendor-quoted');

  // Customer approves quote
  await page.click('#roleBtn');
  await shot('08-customer-quote');
  await page.click('[data-action="approve-quote"]');
  s = await S();
  results.quoteApproved = { status: s.booking.status, total: s.booking.total, eta: s.booking.eta };

  // Vendor: accept -> on the way -> completed
  await page.click('#roleBtn');
  await page.click('[data-action="start-job"]');
  s = await S(); results.onWay = { status: s.booking.status, label: await page.locator('.p-title-row h2').innerText() };
  await page.click('[data-action="complete-job"]');
  s = await S(); results.completed = { status: s.booking.status, total: s.booking.total, earnings: await page.locator('.earn-big').innerText() };
  await shot('09-vendor-paid');
  await page.click('[data-action="partner-earnings"]');
  s = await S(); results.earnings = await page.locator('.earn-hero .amount').innerText();

  // Admin panel
  await page.click('#adminBtn');
  s = await S();
  results.admin = { role: s.role, stats: await page.evaluate(() => { const x = window.__AM.getAdminStats(); return { bookings: x.bookings, gmv: x.gmv, commission: x.commission, verified: x.verifiedPartners, pending: x.pendingPartners, completed: x.completed }; }) };
  await shot('10-admin-overview');
  await page.click('[data-admin-tab="bookings"]');
  results.adminLiveRow = await page.locator('.adm-table tr.live-row').innerText();
  await shot('11-admin-bookings');
  await page.click('[data-admin-tab="users"]');
  await page.click('[data-admin-users-tab="partners"]');
  results.adminPendingBefore = (await S()).admin.partners.filter(p => !p.verified).length;
  await page.locator('[data-action="admin-verify-partner"]').first().click();
  results.adminPendingAfter = (await S()).admin.partners.filter(p => !p.verified).length;
  await shot('12-admin-users');
  await page.click('[data-admin-tab="pricing"]');
  await page.click('[data-admin-commission="15"]');
  s = await S(); let st = await page.evaluate(() => window.__AM.getAdminStats());
  results.adminCommission15 = { rate: s.admin.commission, commissionEarned: st.commission, payout: st.payoutTotal };
  await page.click('[data-admin-commission="10"]');
  await page.click('[data-action="admin-run-payout"]');
  results.payoutProcessed = (await S()).admin.payoutProcessed;
  await shot('13-admin-pricing');
  await page.click('[data-admin-tab="reports"]');
  await shot('14-admin-reports');

  // Vendor rates / Krishi calculator
  await page.evaluate(() => { Object.assign(window.__AM.state, { role: 'partner', partnerTab: 'rates', shopId: 'kisan_ramesh', booking: null }); window.__AM.render(); });
  await page.waitForTimeout(150);
  results.calcDefault = { line: await page.locator('#calcLine').innerText(), total: await page.locator('#calcTotal').innerText() };
  await shot('15-vendor-krishi-rates');
  await page.fill('#calcMins', '60');
  await page.waitForTimeout(100);
  results.calc60 = { line: await page.locator('#calcLine').innerText(), total: await page.locator('#calcTotal').innerText() };
  await page.selectOption('#calcService', 'harvest');
  await page.waitForTimeout(100);
  results.calcHarvest60 = { line: await page.locator('#calcLine').innerText(), total: await page.locator('#calcTotal').innerText() };

  // Vendor registration screen
  await page.evaluate(() => { Object.assign(window.__AM.state, { role: 'partner', partnerTab: 'register' }); window.__AM.render(); });
  await page.waitForTimeout(150);
  await shot('16-vendor-join');
  await page.fill('#joinName', 'Mishra Electrical Works');
  await page.fill('#joinOwner', 'Rajesh Kumar');
  await page.fill('#joinMobile', '98765 43210');
  await page.click('[data-join-cat="Bijli"]');
  const joinState = await S();
  results.joinDraft = { shop: joinState.joinName, owner: joinState.joinOwner, mobile: joinState.joinMobile, cat: joinState.joinCat };
  await page.click('[data-action="join-submit"]');
  s = await S();
  results.joined = { partnerTab: s.partnerTab, partnerCount: s.admin.partners.length, newest: s.admin.partners[0] && s.admin.partners[0].name };

  results.errors = errors;
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
