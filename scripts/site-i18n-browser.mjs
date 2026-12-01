import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(process.env.PLAYWRIGHT_PACKAGE_PATH || import.meta.url);
const {chromium}=require('playwright');
const base=process.env.SITE_TEST_URL || 'http://127.0.0.1:5187';
const slugs=['human-capital-consulting','business-training-design','business-training-instructor','life-career-coaching','personal-counseling','online-japanese-lesson','english-pronunciation-coaching','real-estate-life-ending-consultation','tarot-card-reading','voice-production-narration'];
const paths=['/about','/services','/contact',...slugs.map(s=>'/services/'+s)];
const browser=await chromium.launch({channel:'chrome',headless:true});
const errors=[];
await mkdir('.vercel/i18n-screenshots',{recursive:true});
let checked=0;
try {
  for(const width of [1440,390]) for(const lang of ['ja','en','zh-Hant']) {
    const context=await browser.newContext({viewport:{width,height:960}});
    await context.addInitScript(value=>localStorage.setItem('ldn-platform-language',value),lang);
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    for(const path of paths) {
      await page.goto(base+path);
      await page.locator('main h1').waitFor();
      await page.waitForFunction(value=>document.documentElement.lang===value,lang);
      assert.equal(await page.locator('.page-language-options button[aria-pressed="true"]').getAttribute('lang'),lang);
      assert.equal(await page.locator('header .site-language-select').count(),0);
      const layout=await page.evaluate(()=>{const hero=document.querySelector('.page-hero').getBoundingClientRect();const control=document.querySelector('.page-language-control').getBoundingClientRect();const title=document.querySelector('main h1').getBoundingClientRect();return {bottom:hero.bottom-control.bottom,belowTitle:control.top>=title.bottom,inside:control.left>=hero.left&&control.right<=hero.right};});
      assert.ok(layout.bottom>=17&&layout.bottom<=20&&layout.belowTitle&&layout.inside,JSON.stringify({width,lang,path,layout}));
      if(path==='/about') {const text=await page.locator('main').innerText();for(const value of ['85','1,300','3,000']) assert.ok(text.includes(value));}
      if(path==='/contact'&&lang==='zh-Hant') assert.equal(await page.locator('label').filter({has:page.locator('input[value="法人"]')}).innerText(),'公司');
      assert.ok((await page.locator('main h1').innerText()).length>0);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
      assert.equal(overflow,false,`${width}/${lang}${path} horizontal overflow`);
      if(lang!=='ja') assert.equal((await page.locator('main').innerText()).includes('サービス概要'),false);
      if(path==='/services/life-career-coaching') {
        await page.locator('.career-plan-comparison-control button').click();
        await page.locator('#career-plan-comparison').waitFor();
        assert.ok((await page.locator('#career-plan-comparison').innerText()).includes('75,000'));
      }
      if(lang!=='ja'&&['/about','/contact','/services/life-career-coaching','/services/tarot-card-reading'].includes(path)) await page.screenshot({path:`.vercel/i18n-screenshots/${width}-${lang}-${path.replaceAll('/','_')}.png`,fullPage:true});
      checked++;
    }
    await page.goto(base+'/contact');
    let payload;
    await page.route('**/api/contact',route=>{payload=route.request().postDataJSON();return route.fulfill({status:200,contentType:'application/json',body:'{"message":"OK"}'});});
    await page.locator('input[name=name]').fill('Local verification');
    await page.locator('input[name=email]').fill('verification@example.invalid');
    await page.locator('input[name=clientType][value="個人"]').check();
    await page.locator('input[name=topics]').first().check();
    await page.locator('textarea[name=message]').fill('Local-only form verification. Not sent.');
    await page.locator('button[type=submit]').click();
    await page.locator('.form-success').waitFor();
    assert.equal(payload.displayLanguage,lang);
    assert.equal(payload.clientType,'個人');
    assert.equal(payload.inquiryType,'人的資本経営コンサルティング');
    await context.close();
  }
  const context=await browser.newContext();const page=await context.newPage();
  await page.goto(base+'/services');
  await page.locator('.page-language-options button[lang="en"]').click();
  await page.locator('.main-nav a[href="/contact"]').click();
  assert.equal(await page.locator('.page-language-options button[aria-pressed="true"]').getAttribute('lang'),'en');
  await page.reload();assert.equal(await page.locator('.page-language-options button[aria-pressed="true"]').getAttribute('lang'),'en');
  await page.goto(base+'/');
  assert.equal(await page.locator('.main-nav a[href="/contact"]').innerText(),'Contact');
  const contactHeading=page.locator('.cta-band h2');
  assert.deepEqual(await page.locator('main > section').evaluateAll(sections=>sections.map(section=>section.querySelector('.eyebrow')?.textContent)),['Official Site','About','Contact','Entrances','Featured Services','Site Guide']);
  assert.equal(await contactHeading.innerText(),'最適なサービスを提案します。\nまずは気軽に問い合わせを。');
  assert.equal(await contactHeading.locator('br').count(),1);
  await context.close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pageViewportLanguageChecks:checked,formChecks:6,languageRetention:true,browserErrors:0}));
} finally {await browser.close();}
