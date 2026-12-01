import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.PLAYWRIGHT_PACKAGE_PATH || import.meta.url)('playwright');
const base = process.env.SITE_TEST_URL || 'http://127.0.0.1:5187';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
let checks = 0;
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    for (const path of ['/', '/about', '/services', '/services/life-career-coaching', '/contact', '/learning', '/counseling/booking', '/tarot/booking', '/terms']) {
      await page.goto(base + path);
      const button = page.locator('.back-to-top');
      await button.waitFor({ state: 'attached' });
      assert.equal(await button.isVisible(), false);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await button.waitFor({ state: 'visible' });
      const rect = await button.boundingBox();
      assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= 800);
      if (path === '/') await button.screenshot({ path: `.vercel/back-to-top-${width}.png` });
      await button.focus();
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.scrollY === 0);
      assert.equal(await button.isVisible(), false);
      assert.equal(await page.locator('.brand-mark').evaluate(el => el === document.activeElement), true, `${width} ${path}: ${await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 250))}`);
      checks++;
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.locator('.back-to-top').waitFor({ state: 'visible' });
    await page.locator('.back-to-top').click();
    assert.equal(await page.evaluate(() => window.scrollY), 0);
    for (const [lang, label] of [['en', 'Back to top'], ['zh-Hant', '返回頁首']]) {
      await page.evaluate(value => localStorage.setItem('ldn-platform-language', value), lang);
      await page.goto(base + '/');
      assert.equal(await page.locator('.back-to-top').getAttribute('aria-label'), label);
    }
    assert.equal(await page.locator('.cta-band h2').innerText(), '最適なサービスを提案します。\nまずは気軽に問い合わせを。');
    await page.close();
  }
  console.log(JSON.stringify({ pageViewportChecks: checks, keyboard: true, reducedMotion: true, translatedLabels: true, homeCopy: true }));
} finally { await browser.close(); }
