import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { setTimeout } from 'node:timers/promises';
import { mkdir, readFile } from 'node:fs/promises';
const securityPolicy=JSON.parse(await readFile('vercel.json','utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'3122'},stdio:'ignore'});
let browser;
try{
  for(let i=0;i<50;i++){try{if((await fetch('http://localhost:3122/')).ok)break;}catch{}await setTimeout(100);}
  await mkdir('outputs/qadam-redesign',{recursive:true});
  browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  for(const role of ['admin','specialist'])for(const language of ['ru','kk'])for(const width of [375,768,1440,2048]){
    const page=await browser.newPage({viewport:{width,height:1000},timezoneId:'Asia/Qyzylorda'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.clock.install({time:new Date('2026-12-09T04:00:00Z')});
    await page.addInitScript(lang=>localStorage.setItem('qadam.center.language',lang),language);
    await page.goto(`http://localhost:3122/tests/fixtures/center-design.html?role=${role}&count=250`);await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('.center-daily-metrics>button').count(),3);
    const centerLogo=page.locator('.center-hero-logo');assert.ok(await centerLogo.isVisible(),'Damu logo stays visible without opening the mobile menu');assert.ok((await centerLogo.boundingBox()).width>=(width<=760?64:140),'center logo is large enough to recognize');
    assert.ok(await centerLogo.evaluate(element=>element.getAnimations().some(animation=>{const timing=animation.effect.getTiming();return timing.duration>=2000&&timing.duration*timing.iterations<=5000;})),'Damu logo has noticeable but finite branded motion');
    assert.ok(await page.locator('.center-page').evaluate(element=>element.getAnimations({subtree:true}).every(animation=>animation.effect.getComputedTiming().endTime<=5000)),'decorative workplace motion is finite and ends within five seconds');
    assert.ok(await page.locator('.center-logo-panel').evaluate(element=>element.getAnimations().some(animation=>animation.animationName==='damu-enter')),'center logo appears with quiet entry motion');await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.center-page').evaluate(element=>element.getAnimations({subtree:true}).length),0,'center including decorative pseudo-elements respects reduced motion');await page.emulateMedia({reducedMotion:'no-preference'});
    assert.equal(await page.locator('.center-today-session').count(),3);
    assert.match(await page.locator('.center-header-context time').innerText(),language==='kk'?/9 желтоқсан 2026/:/9 декабря 2026/);
    const go=async view=>{if(!(await page.locator(`.center-nav [data-view="${view}"]`).isVisible()))await page.locator('[data-center-menu]').click();await page.locator(`.center-nav [data-view="${view}"]`).click();};
    if(width>760){const activeNav=page.locator('.center-nav-button.is-active');await activeNav.hover();assert.equal(await activeNav.evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(222, 248, 237)','hover keeps active Damu navigation readable');await page.mouse.move(width-1,999);}
    const checkOverflow=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow');
    await checkOverflow();
    if(role==='admin')await page.screenshot({path:`outputs/qadam-redesign/center-today-${language}-${width}.png`,fullPage:true});
    await go('students');
    assert.equal(await page.locator('.center-entering').count(),0,'workplace entry animation must not replay on navigation or typing');
    assert.equal(await page.locator('.center-student-row').count(),250);
    if(role==='admin')await page.screenshot({path:`outputs/qadam-redesign/center-students-${language}-${width}.png`,fullPage:false});
    await page.locator('[name="student_search"]').fill('Сынақ 249');assert.equal(await page.locator('.center-student-row').count(),1);
    assert.match(await page.locator('.center-student-row').innerText(),/249/);
    await checkOverflow();
    await page.locator('[data-records]').click();assert.equal(await page.locator('[role="alert"]').count(),0,'profile must open without obsolete loader errors');
    assert.equal(await page.locator('.center-students-card').count(),0);
    if(role==='admin')await page.screenshot({path:`outputs/qadam-redesign/center-profile-${language}-${width}.png`,fullPage:true});
    await page.locator('[name="guardian_name"]').fill('Сақталмаған тест · черновик');
    await page.locator('[data-child-section="access"]').click();assert.match(await page.locator('.center-parent-access').innerText(),/ЖСН|ИИН/);
    await page.locator('[data-child-section="attendance"]').click();await page.locator('[data-record-month="-1"]').click();assert.equal(await page.locator('[role="alert"]').count(),0,'records month changes without loader errors');await page.locator('[data-record-month="1"]').click();
    await page.locator('[data-child-section="profile"]').click();
    assert.equal(await page.locator('[name="guardian_name"]').inputValue(),'Сақталмаған тест · черновик','profile draft survives section navigation');
    await page.locator('[data-child-section="assessment"]').click();
    await page.locator('[data-assessment-mode="full"]').click();
    await page.locator('.center-assessment fieldset input').first().check();
    await page.locator(`[data-language="${language==='ru'?'kk':'ru'}"]`).click();
    assert.equal(await page.locator('.center-assessment input:checked').count(),1,'assessment draft survives language change');
    await page.locator(`[data-language="${language}"]`).click();
    await page.locator('[data-child-section="homework"]').click();
    assert.equal(await page.locator('[name="homework_search"]').count(),1,'exercise picker has search');
    await page.locator('[name="homework_search"]').fill('Қалаған');
    assert.ok(await page.locator('.center-homework-options>label:visible').count()>0);
    await page.locator('.center-homework-options>label:visible input').first().check();
    await page.locator('[name="homework_search"]').fill('');
    assert.equal(await page.locator('.center-homework-options input:checked').count(),1,'search preserves exercise selection');
    await page.locator('[data-child-section="access"]').click();
    assert.equal(await page.locator('[data-child-section="billing"]').count(),role==='admin'?1:0);
    await checkOverflow();
    if(role==='admin')await page.screenshot({path:`outputs/qadam-redesign/center-access-${language}-${width}.png`,fullPage:true});
    await go('schedule');await checkOverflow();
    assert.ok(await page.locator('.center-month-title').innerText().then(s=>/2026/.test(s)));
    if(role==='admin')await page.screenshot({path:`outputs/qadam-redesign/center-schedule-${language}-${width}.png`,fullPage:true});
    if(role==='admin'){await go('payments');await checkOverflow();await page.screenshot({path:`outputs/qadam-redesign/center-payments-${language}-${width}.png`,fullPage:false});}
    assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>window.designWrites.length),0,'design inspection must not mutate even fixture records');
    console.log(`PASS center ${role} ${language} ${width}: daily work, 250 students, search, child sections, permissions, schedule, no overflow`);await page.close();
  }
  {
    const page=await browser.newPage({viewport:{width:1440,height:1000},timezoneId:'America/Los_Angeles'});await page.clock.install({time:new Date('2026-12-09T04:00:00Z')});await page.goto('http://localhost:3122/tests/fixtures/center-design.html?role=admin&count=1');
    await page.locator('.center-nav [data-view="schedule"]').click();assert.equal(await page.locator('[name="starts_at"]').inputValue(),'2026-12-09T12:00','new session keeps selected civil date in western browser zone');
    const edit=page.locator('[data-edit-session]').first();await edit.click();const topic=page.locator('.center-schedule-form [name="topic"]');const original=await topic.inputValue();await topic.fill('Cancelled draft');await page.locator('[data-cancel-edit]').click();await edit.click();assert.equal(await topic.inputValue(),original,'explicit Cancel discards edit draft');
    await page.locator('[data-cancel-edit]').click();await page.locator('[data-new-session]').first().click();await page.locator('.center-schedule-form [name="child_id"]').selectOption({index:1});await page.locator('.center-schedule-form [name="topic"]').fill('Synthetic timezone check');await page.locator('.center-schedule-form button[type="submit"]').click();await page.waitForFunction(()=>window.designWrites.some(write=>write.table==='center_sessions'));assert.equal(await page.evaluate(()=>window.designWrites.find(write=>write.table==='center_sessions').body.starts_at),'2026-12-09T07:00:00.000Z','untouched default saves the selected day at noon Qyzylorda');
    await page.close();console.log('PASS center timezone, submitted default and explicit edit cancellation');
  }
  for(const language of ['ru','kk'])for(const width of [375,768,1440,2048]){
    const page=await browser.newPage({viewport:{width,height:1000},timezoneId:'Asia/Qyzylorda'});const errors=[];const writes=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('https://iismpbsapzmacxqraecx.supabase.co/**',route=>{if(!['GET','HEAD','OPTIONS'].includes(route.request().method()))writes.push(route.request().url());return route.abort();});
    await page.addInitScript(lang=>{const old=JSON.parse(localStorage.getItem('qadam.parent.mvp.v2')||'{}');old.language=lang;localStorage.setItem('qadam.parent.mvp.v2',JSON.stringify(old));},language);
    await page.route('http://localhost:3122/',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'Content-Security-Policy':securityPolicy}});});
    const cspErrors=[];page.on('console',msg=>{if(msg.type()==='error'&&/Content Security Policy|Refused to|violates.*directive/i.test(msg.text()))cspErrors.push(msg.text());});
    await page.goto('http://localhost:3122/');await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('.qadam-public img').count(),6,'all existing photographs remain visible in the public experience');assert.ok(await page.locator('.public-hero-photo img').evaluate(image=>image.getAnimations().some(animation=>animation.animationName==='qadam-photo-drift')),'hero photograph has live motion in normal mode');
    if(!(await page.locator(`.public-header [data-lang="${language}"]`).first().isVisible()))await page.locator('[data-header-menu-toggle]').click();await page.locator(`.public-header [data-lang="${language}"]:visible`).click();
    writes.length=0;
    assert.equal(await page.locator('.public-hero-tools li').count(),3);assert.equal(await page.locator('.public-practice-cards li svg').count(),3,'parent activities have crisp visual explanations');
    assert.equal(await page.locator('[data-demo-note]').count(),0,'default demo shows one action instead of a long form');
    assert.ok(await page.locator('.public-section:not(.public-final)').evaluateAll(elements=>elements.every(element=>{const style=getComputedStyle(element);return parseFloat(style.paddingTop)<=56&&parseFloat(style.paddingBottom)<=56;})),'landing sections avoid oversized empty vertical gaps');
    if(width>=1440){const hero=await page.locator('.public-hero').boundingBox();assert.ok(hero.height<=760,'desktop hero does not waste a full screen on whitespace');assert.ok(hero.width>=width*.85,'wide landing uses the available desktop width');}
    assert.equal(await page.locator('[data-public-demo]').count(),1);
    await page.locator('[data-demo-attendance]').click();assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'1');
    await page.locator('.public-demo-stages [data-demo-step="note"]').click();await page.locator('[data-demo-note]').fill('Сынақ · local demo note');await page.locator('.public-demo-stages [data-demo-step="result"]').click();assert.equal(await page.locator('[data-demo-note]').count(),0);assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'1');await page.locator('.public-demo-stages [data-demo-step="note"]').click();assert.equal(await page.locator('[data-demo-note]').inputValue(),'Сынақ · local demo note');await page.locator('[data-demo-tab="family"]').click();assert.match(await page.locator('[role="tabpanel"]').innerText(),/local demo note/);
    await page.locator('[data-demo-tab="center"]').focus();await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('[data-demo-tab="family"]').getAttribute('aria-selected'),'true');await page.locator('[data-demo-tab="center"]').click();assert.equal(await page.locator('[data-demo-note]').inputValue(),'Сынақ · local demo note');
    await page.locator('.public-demo-stages [data-demo-step="attendance"]').click();await page.locator('[data-demo-attendance]').click();await page.locator('.public-demo-stages [data-demo-step="note"]').click();
    const timerCase=language==='ru'&&width===1440;if(timerCase)await page.setViewportSize({width,height:1600});
    for(const lang of [language==='ru'?'kk':'ru',language]){if(!(await page.locator(`.public-header [data-lang="${lang}"]:visible`).count()))await page.locator('[data-header-menu-toggle]').click();await page.locator(`.public-header [data-lang="${lang}"]:visible`).click();assert.equal(await page.locator('[data-demo-note]').inputValue(),'Сынақ · local demo note','language changes preserve the current demo stage and note');assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'0');}
    if(timerCase){await page.waitForTimeout(5000);assert.equal(await page.locator('.public-demo-progress').getAttribute('aria-valuenow'),'0','language remount cannot autoplay over an explicit unmark');await page.setViewportSize({width,height:1000});}
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'public overflow');assert.deepEqual(errors,[]);assert.deepEqual(cspErrors,[],'public works with production CSP');assert.equal(writes.length,0,'demo must not send writes');
    await page.locator('[data-motion-toggle]').click();await page.locator('.public-family-photo').scrollIntoViewIfNeeded();await page.evaluate(async()=>{await Promise.all([...document.images].map(image=>{image.loading='eager';return image.decode();}));});assert.ok(await page.locator('.public-family-photo img').evaluate(image=>image.naturalWidth>0),'family image loads');await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`outputs/qadam-redesign/public-${language}-${width}.png`,fullPage:true,animations:'disabled'});console.log(`PASS public ${language} ${width}: local demo, note persistence, keyboard tabs, no writes, no overflow`);await page.close();
  }
  const staticContext=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:1000}});const staticPage=await staticContext.newPage();await staticPage.route('http://localhost:3122/',async route=>route.fulfill({contentType:'text/html',body:await readFile('dist/index.html','utf8')}));await staticPage.goto('http://localhost:3122/');assert.equal(await staticPage.locator('.public-hero-tools li').count(),3,'built HTML includes capability cards without JavaScript');assert.equal(await staticPage.locator('.public-practice-cards svg').count(),3,'built HTML includes illustrations without JavaScript');assert.ok(await staticPage.locator('#public-title').isVisible(),'meaningful public HTML without JavaScript');assert.ok(await staticPage.locator('.public-faq-items summary').count()>0);await staticPage.screenshot({path:'outputs/qadam-redesign/public-without-javascript.png',fullPage:true});await staticContext.close();
  for(const language of ['ru','kk'])for(const width of [375,1440]){
    const page=await browser.newPage({viewport:{width,height:1000},timezoneId:'Asia/Qyzylorda'});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(lang=>localStorage.setItem('qadam.family.language',lang),language);
    await page.goto('http://localhost:3122/tests/fixtures/family-design.html');await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('.center-page').evaluate(el=>getComputedStyle(el).display),'block','family is not a staff-sidebar grid');
    assert.equal(await page.locator('.qadam-intro,[data-dot-word],[data-marquee-track]').count(),0);
    assert.ok(await page.locator('.family-homework').isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'family overflow');assert.deepEqual(errors,[]);
    await page.screenshot({path:`outputs/qadam-redesign/family-${language}-${width}.png`,fullPage:true});console.log(`PASS family ${language} ${width}: own-child dashboard, distinct shell, no decoration, no overflow`);await page.close();
  }
  for(const width of [375,1440]){
    const page=await browser.newPage({viewport:{width,height:1000}});await page.route('https://iismpbsapzmacxqraecx.supabase.co/**',route=>route.abort());
    await page.goto('http://localhost:3122/login');await page.locator('#login-form').waitFor();assert.equal(await page.locator('.auth-steps').count(),0,'login does not force parent onboarding');
    await page.locator('[data-login-method="iin"]').click();const identifier=page.locator('#login-form input[autocomplete="username"]');await identifier.fill('123456789012');
    const password=page.locator('#login-form input[name="password"]');await password.fill('Synthetic-Password-2026');await page.locator('[data-password-toggle]').click();assert.equal(await password.getAttribute('type'),'text');assert.equal(await password.inputValue(),'Synthetic-Password-2026');await page.locator('[data-password-toggle]').click();assert.equal(await password.getAttribute('type'),'password');
    assert.equal(await page.locator('.qadam-intro').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'auth overflow');await password.fill('');await identifier.fill('');
    await page.screenshot({path:`outputs/qadam-redesign/login-${width}.png`,fullPage:true});await page.locator('[data-login-method="email"]').click();assert.equal(await identifier.getAttribute('type'),'email');console.log(`PASS login ${width}: email/IIN, password visibility, no onboarding or decoration, no overflow`);await page.close();
  }
}finally{await browser?.close();server.kill();}
