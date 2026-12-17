import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {setTimeout} from 'node:timers/promises';
import {mkdir} from 'node:fs/promises';
const require=createRequire(import.meta.url);const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'3124'},stdio:'ignore'});let browser;
const url='http://localhost:3124/tests/fixtures/public-motion.html';
try{
  for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await setTimeout(100);}
  await mkdir('outputs/qadam-redesign',{recursive:true});browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  let context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.locator('.qadam-intro').waitFor({state:'visible',timeout:1500});
  assert.equal(await page.locator('[data-intro-skip]').evaluate(el=>el===document.activeElement),true);
  await page.screenshot({path:'outputs/qadam-redesign/public-intro.png',fullPage:false});
  await page.locator('[data-intro-skip]').click();assert.equal(await page.locator('.qadam-intro').count(),0);assert.equal(await page.locator('body>[inert]').count(),0);
  await page.reload();await page.waitForLoadState('networkidle');assert.equal(await page.locator('.qadam-intro').count(),0,'intro is session-only');
  await page.locator('.public-demo-stages [data-demo-step="note"]').click();await page.locator('[data-demo-note]').fill('user-controlled note');await page.waitForTimeout(5000);assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'0','interaction stops autoplay');
  await page.locator('[data-motion-toggle]').click();assert.equal(await page.locator('[data-public-page]').evaluate(el=>el.classList.contains('is-motion')),false);assert.equal(await page.locator('[data-dot-word] animate').count(),0);assert.equal(await page.locator('[data-demo-note]').inputValue(),'user-controlled note');
  await page.locator('[data-public-demo]').scrollIntoViewIfNeeded();await page.locator('[data-motion-toggle]').evaluate(button=>button.click());await page.waitForTimeout(5000);assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'0','restoring motion must not overwrite an explicitly controlled demo');await page.locator('[data-motion-toggle]').evaluate(button=>button.click());
  await page.reload();await page.waitForLoadState('networkidle');assert.equal(await page.locator('[data-motion-toggle]').getAttribute('aria-pressed'),'true','motion preference persists');
  assert.deepEqual(errors,[]);console.log('PASS motion: skip, focus/inert restore, session-only, autoplay cancellation, preference, static SVG');await context.close();
  context=await browser.newContext({viewport:{width:2048,height:1000}});page=await context.newPage();await page.goto(url);await page.locator('.qadam-intro').waitFor({state:'visible'});const started=Date.now();await page.locator('.qadam-intro').waitFor({state:'hidden',timeout:2800});assert.ok(Date.now()-started<=2600,'intro maximum duration');
  await page.locator('.public-marquee').scrollIntoViewIfNeeded();const widths=await page.locator('.public-marquee-group').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));assert.ok(widths[0]>=2048);assert.ok(Math.abs(widths[0]-widths[1])<1);assert.equal(await page.locator('canvas').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('[data-public-page]').evaluate(el=>el.classList.contains('is-motion')),false);assert.equal(await page.locator('[data-dot-word] animate').count(),0);await page.screenshot({path:'outputs/qadam-redesign/public-reduced-motion.png',fullPage:true});console.log('PASS motion: timed exit, seamless 2048px marquee groups, live reduced motion, no Canvas');await context.close();
  context=await browser.newContext({reducedMotion:'reduce'});page=await context.newPage();await page.goto(url);await page.waitForLoadState('networkidle');assert.equal(await page.locator('.qadam-intro').count(),0);assert.equal(await page.locator('[data-motion-toggle]').getAttribute('aria-pressed'),'true');await context.close();
  context=await browser.newContext();await context.addInitScript(()=>{Object.defineProperty(window,'sessionStorage',{get(){throw Error('blocked storage');}});Object.defineProperty(window,'localStorage',{get(){throw Error('blocked storage');}});});page=await context.newPage();await page.goto(url);await page.waitForLoadState('networkidle');assert.ok(await page.locator('#public-title').isVisible());assert.equal(await page.locator('.qadam-intro').count(),0);await context.close();
  context=await browser.newContext();page=await context.newPage();await page.goto(url);await page.locator('.qadam-intro').waitFor({state:'visible'});await page.evaluate(()=>window.leaveMotionFixture());assert.equal(await page.locator('.qadam-intro').count(),0);assert.equal(await page.locator('body>[inert]').count(),0);assert.equal(await page.locator('[data-public-page]').count(),0);await page.waitForTimeout(2300);assert.equal(await page.locator('.qadam-intro').count(),0);assert.ok(await page.locator('.center-page').isVisible());console.log('PASS motion: initial reduced motion, blocked storage, cleanup on workspace change');await context.close();
}finally{await browser?.close();server.kill();}
