import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const base=process.env.QA_URL||'http://127.0.0.1:4174'
await mkdir('qa-output',{recursive:true})
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const context=await browser.newContext({viewport:{width:1440,height:960},deviceScaleFactor:1})
const page=await context.newPage();const errors=[];const badResponses=[];const checks=[]
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)badResponses.push(r.status()+' '+r.url())})
const check=(name,condition)=>{assert.ok(condition,name);checks.push(name)}
const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
try{
 await page.goto(base+'/?webgl=off',{waitUntil:'networkidle'})
 await page.screenshot({path:'qa-output/intro.png'})
 await page.locator('.splash').waitFor({state:'detached',timeout:4500})
 await page.reload({waitUntil:'networkidle'});check('Intro plays only once per session',await page.getByRole('dialog',{name:'ANICRAZE introduction'}).count()===0)
 for(const width of [1440,1280,1024,768,430,390,375]){
  await page.setViewportSize({width,height:width<700?844:960})
  await page.goto(base+'/?webgl=off',{waitUntil:'networkidle'})
  await page.screenshot({path:`qa-output/home-${width}.png`})
  check(`Home no horizontal overflow at ${width}`,await overflow())
  for(const selector of ['#collections','.featured','.brand-statement','.shops-preview','.enquiry-cta','.footer']){
   await page.locator(selector).scrollIntoViewIfNeeded();await page.waitForTimeout(300)
   check(`${selector} no overflow at ${width}`,await overflow())
  }
  check(`Visible images load at ${width}`,await page.locator('img:visible').evaluateAll(imgs=>imgs.filter(i=>i.getBoundingClientRect().top<innerHeight&&i.getBoundingClientRect().bottom>0).every(i=>i.complete&&i.naturalWidth>0)))
 }
 await page.setViewportSize({width:1440,height:960});await page.goto(base,{waitUntil:'networkidle'});await page.waitForTimeout(1600)
 check('WebGL canvas initializes',await page.locator('canvas').count()===1)
 await page.screenshot({path:'qa-output/home-webgl-1440.png'})
 const height=await page.locator('.showroom').evaluate(el=>el.offsetHeight-innerHeight)
 for(const [name,p] of [['story',.55],['composition',.98]]){await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),height*p);await page.waitForTimeout(1300);await page.screenshot({path:`qa-output/${name}-1440.png`})}
 await page.locator('#collections').scrollIntoViewIfNeeded();await page.waitForTimeout(850);await page.screenshot({path:'qa-output/collections-1440.png'})
 await page.locator('.featured').scrollIntoViewIfNeeded();await page.waitForTimeout(850);await page.screenshot({path:'qa-output/featured-1440.png'})
 await page.evaluate(()=>{const canvas=document.querySelector('canvas');const gl=canvas?.getContext('webgl2');gl?.getExtension('WEBGL_lose_context')?.loseContext()});await page.waitForTimeout(500);check('WebGL context loss restores DOM fallback',await page.locator('.scene-fallback.is-visible').count()===1)
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/?webgl=off',{waitUntil:'networkidle'})
 await page.getByRole('button',{name:'Open navigation'}).click();check('Mobile menu opens',await page.locator('.mobile-menu').isVisible());await page.keyboard.press('Escape');await page.locator('.mobile-menu').waitFor({state:'hidden'});check('Mobile menu closes with Escape',!await page.locator('.mobile-menu').isVisible());await page.getByRole('button',{name:'Open navigation'}).click();await page.locator('.mobile-menu').getByRole('link',{name:'Products'}).click();await page.waitForURL('**/products');await page.locator('.mobile-menu').waitFor({state:'hidden'});check('Mobile menu closes after navigation',!await page.locator('.mobile-menu').isVisible())
 await page.getByRole('button',{name:'Naruto',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.catalogue-product').length===3);check('Universe filter',await page.locator('.catalogue-product').count()===3)
 await page.getByRole('textbox',{name:'Search collection'}).fill('Itachi');await page.waitForFunction(()=>document.querySelectorAll('.catalogue-product').length===1);check('Character search',await page.locator('.catalogue-product').count()===1)
 await page.getByRole('button',{name:/Quick preview/}).click();await page.locator('.product-preview').waitFor({state:'visible'});check('Quick preview opens',await page.locator('.product-preview').isVisible());await page.keyboard.press('Escape');await page.locator('.product-preview').waitFor({state:'hidden'});check('Quick preview Escape closes',!await page.locator('.product-preview').isVisible())
 for(const route of ['/products/kakashi-hatake','/categories','/shops','/about','/contact','/privacy','/not-a-route']){
  await page.goto(base+route,{waitUntil:'networkidle'});check(`Direct refresh ${route}`,await page.locator('h1').count()===1);check(`Route no overflow ${route}`,await overflow())
 }
 await page.goto(base+'/contact?product=Kakashi%20Hatake',{waitUntil:'networkidle'})
 await page.getByRole('button',{name:'Prepare my enquiry'}).click();check('Empty enquiry does not prepare',await page.locator('.prepared-enquiry').count()===0)
 await page.locator('[name=name]').fill('Local Preview Visitor');await page.locator('[name=phone]').fill('9800000000');await page.locator('[name=message]').fill('Please share availability for this piece.');await page.locator('.consent input').check();await page.getByRole('button',{name:'Prepare my enquiry'}).click();await page.locator('.prepared-enquiry').waitFor({state:'visible'});check('Valid enquiry prepares an honest handoff',await page.getByText('Your message has not been sent.',{exact:false}).count()===1)
 check('WhatsApp destination is official public number',(await page.getByRole('link',{name:'Continue in WhatsApp'}).getAttribute('href')).startsWith('https://wa.me/918010526600?text='))
 await page.getByRole('button',{name:'Edit enquiry'}).click();check('Editing retains the entered enquiry',await page.locator('[name=name]').inputValue()==='Local Preview Visitor')
 const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const reducedPage=await reduced.newPage();await reducedPage.goto(base,{waitUntil:'networkidle'});check('Reduced motion skips intro',await reducedPage.locator('.splash').count()===0);check('Reduced motion has no WebGL',await reducedPage.locator('canvas').count()===0);await reducedPage.screenshot({path:'qa-output/reduced-motion-390.png'});await reduced.close()
 check('No uncaught browser errors',errors.length===0);check('No unexpected HTTP errors',badResponses.length===0)
 await writeFile('qa-output/results.json',JSON.stringify({passed:checks.length,failed:0,checks,errors,badResponses},null,2));console.log(JSON.stringify({passed:checks.length,failed:0,errors,badResponses}))
}catch(e){await page.screenshot({path:'qa-output/failure.png'});console.error(e);await writeFile('qa-output/results.json',JSON.stringify({passed:checks.length,failed:1,checks,errors,badResponses,error:e.message},null,2));process.exitCode=1}finally{await browser.close()}
