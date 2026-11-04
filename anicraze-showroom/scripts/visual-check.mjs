import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
try{
 const context=await browser.newContext({viewport:{width:390,height:844}})
 await context.addInitScript(()=>sessionStorage.setItem('anicraze-intro','seen'))
 const page=await context.newPage();await page.goto('http://127.0.0.1:4174/',{waitUntil:'networkidle'});await page.waitForTimeout(1700)
 assert.equal(await page.locator('canvas').count(),1)
 await page.screenshot({path:'qa-output/mobile-webgl-390.png'})
 const distance=await page.locator('.showroom').evaluate(el=>el.offsetHeight-innerHeight)
 await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),distance*.528);await page.waitForTimeout(1300);await page.screenshot({path:'qa-output/mobile-story-390.png'})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),distance*.98);await page.waitForTimeout(1300);await page.screenshot({path:'qa-output/mobile-composition-390.png'})
 await page.setViewportSize({width:1440,height:960});await page.goto('http://127.0.0.1:4174/?webgl=off',{waitUntil:'networkidle'})
 await page.locator('.shops-preview').scrollIntoViewIfNeeded();await page.waitForTimeout(850);await page.screenshot({path:'qa-output/shops-1440.png'})
 await page.locator('.enquiry-cta').scrollIntoViewIfNeeded();await page.waitForTimeout(850);await page.screenshot({path:'qa-output/enquiry-1440.png'})
 console.log('PASS: actual mobile WebGL, scroll composition, no overflow, and section screenshots')
}finally{await browser.close()}
