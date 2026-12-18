// Records the Apna Mistri auto demo with headless Chrome (Playwright).
// Usage: node tools/record-demo.js <outDir> [url]
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.PW_CORE || 'playwright-core');

(async () => {
  const outDir = path.resolve(process.argv[2] || path.join(process.cwd(), 'recordings'));
  const url = process.argv[3] || 'file:///' + path.join(process.cwd(), 'apna-mistri-demo.html').replace(/\\/g, '/');
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
    args: ['--force-device-scale-factor=1', '--hide-scrollbars', '--disable-features=CalculateNativeWinOcclusion']
  });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    recordVideo: { dir: outDir, size: { width: 1280, height: 720 } }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(900);
  await page.click('#autoBtn');
  await page.waitForSelector('#outro.show', { state: 'visible', timeout: 110000 });
  await page.waitForTimeout(4500);

  const state = await page.evaluate(() => ({
    role: window.__AM.state.role,
    partnerTab: window.__AM.state.partnerTab,
    bookingStatus: window.__AM.state.booking && window.__AM.state.booking.status,
    bookingTotal: window.__AM.state.booking && window.__AM.state.booking.total,
    demoMs: window.__lastDemoMs,
    layoutY: document.querySelector('.layout').getBoundingClientRect().y,
    outroY: document.querySelector('#outro').getBoundingClientRect().y
  }));
  const video = page.video();
  await context.close();
  await browser.close();
  const videoPath = await video.path();
  console.log(JSON.stringify({ videoPath, state, errors }, null, 2));
  if (errors.length) process.exitCode = 2;
})().catch(err => { console.error(err); process.exit(1); });
