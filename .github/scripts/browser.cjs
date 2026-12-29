// Checks every edition, or only the ones named: node browser.cjs ar
// From the repository root, with the same playwright-core used by the fibre renderer.
const { readFileSync } = require('node:fs');
const { chromium } = require('playwright-core');
const { launchChromium } = require('../fibre/browser-safety.cjs');

const origin = 'https://portfolio.test';
const csp = readFileSync('_headers', 'utf8').match(/Content-Security-Policy: (.*)/)[1];
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css',
  avif: 'image/avif', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };

const langs = ['en', 'ro', 'ar'];

async function serve(route) {
  const url = new URL(route.request().url());
  if (url.origin !== origin) return route.abort();
  const file = url.pathname.slice(1).replace(/^((?:ro|ar)\/)?$/, '$1index.html');
  if (!/^(?:(?:ro|ar)\/)?index\.html$|^assets\/[\w./-]+$|^favicon\.svg$/.test(file)) return route.abort();
  await route.fulfill({ path: file, contentType: types[file.split('.').pop()],
    headers: { 'Content-Security-Policy': csp } });
}

async function checkPage(browser, lang, theme) {
  const page = await browser.newPage({ colorScheme: theme, reducedMotion: 'reduce' });
  const url = origin + (lang === 'en' ? '/' : '/' + lang + '/');
  const [back, forward] = lang === 'ar' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  const at = width => page.setViewportSize({ width, height: 900 });
  const check = (ok, message) => {
    if (!ok) throw Error(lang + ' ' + theme + ' · ' + message);
  };
  page.setDefaultTimeout(5000);
  try {
    await page.route('**/*', serve);
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { if (window.deny) throw Error('denied'); } }
    }));
    // The closing fibre in the opposite theme stays pending until the retention check below.
    const next = theme === 'dark' ? 'light' : 'dark';
    let resume, fibreRequested = false;
    const pending = new Promise(resolve => { resume = resolve; });
    await page.route('**/fibre-spliced-*' + next + '*', async route => {
      fibreRequested = true; await pending; await serve(route);
    });
    await page.goto(url);
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.click('.ledger summary');
    for (const width of [320, 390, 699, 700, 768, 820, 1366]) {
      await at(width);
      check(await page.evaluate(() => {
        const rect = el => el.getBoundingClientRect();
        const tabs = rect(document.querySelector('[role=tablist]'));
        const label = rect(document.querySelector('.shelf p'));
        return document.documentElement.scrollWidth <= innerWidth &&
          (tabs.right <= label.left || label.right <= tabs.left || tabs.bottom <= label.top) &&
          [...document.querySelectorAll('[data-filter]')].every(b =>
            rect(b).bottom <= rect(b.parentElement).bottom && rect(b).height >= 36);
      }), 'control bounds at ' + width);
    }

    await page.emulateMedia({ forcedColors: 'active', colorScheme: theme === 'dark' ? 'light' : 'dark' });
    check(await page.evaluate(() => [...document.querySelectorAll('.topo svg')].every(svg =>
      svg.getAttribute('aria-labelledby') === svg.querySelector('title').id &&
      svg.getAttribute('aria-describedby') === svg.querySelector('desc').id &&
      getComputedStyle(svg.querySelector('.t-link')).stroke === getComputedStyle(document.body).color
    )), 'diagram name, description and system foreground');
    await page.emulateMedia({ forcedColors: 'none', colorScheme: theme });
    await at(390);
    await page.locator('.stage').evaluate(el => el.scrollIntoView());
    const tabs = page.locator('[role=tablist]');
    const top = (await tabs.boundingBox()).y;
    await page.focus('[role=tab][aria-selected=true]');
    for (const [key, id] of [[back, 'history'], ['Home', 'next'], [forward, 'capture'], ['End', 'history']]) {
      await page.keyboard.press(key);
      check(await page.locator('#tab-pn-' + id + ':focus[aria-selected=true]').count() &&
        Math.abs((await tabs.boundingBox()).y - top) < 1, 'tab position and focus after ' + key);
    }
    await page.keyboard.press('Tab');
    check(await page.locator('#panel-pn-history:focus').count(), 'focus enters active panel');
    for (const button of await page.locator('[data-copy-email]').all()) {
      await page.evaluate(() => { window.deny = false; });
      await button.click();
      await page.waitForSelector('.is-copied');
      await page.evaluate(() => { window.deny = true; });
      await button.click();
      check(!await page.locator('.is-copied').count() &&
        await button.evaluate(btn => {
          const status = btn.closest('.reach').nextElementSibling;
          return !status.classList.contains('sr-only') && status.textContent === btn.dataset.labelError;
        }),
        'localized clipboard rejection after success');
    }

    // Hold the opposite theme's image until after the page changes colour.
    await page.route('**/prionudge-next-' + next + '-*', async route => { await pending; await serve(route); });
    await page.click('#tab-pn-next');
    await page.locator('.stage').evaluate(el => el.scrollIntoView());
    await page.waitForFunction(() => [...document.querySelectorAll('.slim img')].some(img =>
      img.offsetHeight && img.complete && img.naturalWidth));
    try {
      await page.locator('#contact .fibre').evaluate(el => el.scrollIntoView());
      await page.waitForFunction(() => [...document.querySelectorAll('#contact .fibre img')].some(img =>
        img.offsetHeight && img.naturalWidth));
      check(fibreRequested, 'closing fibre fetched for both themes before a switch');
      await page.locator('#theme-toggle').evaluate(btn => btn.click());
      await page.waitForSelector('html[data-theme=' + next + ']');
      check(await page.locator('#contact .fibre img:visible').evaluateAll(imgs =>
        imgs.length === 1 && imgs[0].naturalWidth > 0), 'closing fibre retained while its replacement loads');
      await page.locator('#theme-toggle').evaluate(btn => btn.click());
      await page.waitForSelector('html[data-theme=' + theme + ']');
      await page.locator('.stage').evaluate(el => el.scrollIntoView());
      await page.locator('#theme-toggle').evaluate(btn => btn.click());
      await page.waitForSelector('html[data-theme=' + next + ']');
      check(await page.locator('.scene .slim img:visible').evaluate((img, old) =>
        img.naturalWidth > 0 && img.classList.contains('shot--' + old), theme),
        'decoded screenshot retained');
    } finally { resume(); }
    await page.waitForSelector('.slim .shot--' + next + ':visible');
    check(await page.locator('.slim img:visible').evaluate(img => img.naturalWidth > 0),
      'replacement image decoded');
    await page.click('#tab-pn-capture');
    await page.click('[data-filter=security]');
    for (const to of langs.filter(l => l !== lang)) {
      await page.locator('#lang-' + to).click();
      await page.waitForSelector('html[lang=' + to + ']' + (to === 'ar' ? '[dir=rtl]' : ':not([dir=rtl])'));
      check(await page.locator('html[data-theme=' + next + '] .ledger[open] [data-filter=security][aria-pressed=true]').count() &&
        await page.locator('#tab-pn-capture[aria-selected=true]').count(),
        'switch to ' + to + ' retains tab, filter and theme');
      check(await page.evaluate(() => {
        const box = document.querySelector('#open-source').getBoundingClientRect();
        return box.top < innerHeight && box.bottom > 0;
      }), 'switch to ' + to + ' stays in the same section');
    }

    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.locator('#theme-toggle').evaluate(btn => { btn.click(); btn.click(); });
    await page.waitForTimeout(450);
    check(!errors.length && await page.locator('html').getAttribute('data-theme') === next,
      'rapid toggles restore theme without unhandled errors');

    await page.route('**/site.*.js', route => route.abort());
    await page.reload();
    check(!await page.locator('[data-js-only]:visible').count() &&
      await page.locator('.scene:visible').count() === 3, 'main script unavailable');
    console.log('PASS', lang, theme);
  } finally { await page.close(); }
}

(async () => {
  const browser = await launchChromium(chromium, __filename, { channel: 'msedge' });
  try {
    for (const lang of langs.filter(l => !process.argv[2] || process.argv.includes(l))) {
      for (const theme of ['dark', 'light']) await checkPage(browser, lang, theme);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
