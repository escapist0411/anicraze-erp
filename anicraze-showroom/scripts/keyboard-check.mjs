import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-sandbox']})
const checks=[]
const check=(name,value)=>{assert.ok(value,name);checks.push(name)}
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const page=await context.newPage();await page.goto('http://127.0.0.1:4174/?webgl=off',{waitUntil:'networkidle'})
 await page.keyboard.press('Tab');check('First keyboard stop is skip-to-content',await page.locator('.skip-link').evaluate(el=>el===document.activeElement))
 check('No invisible focus stops in the screen-reader product list',await page.locator('.sr-only a').count()===0)
 await page.getByRole('button',{name:'Open navigation'}).focus();await page.keyboard.press('Enter');check('Menu opens with keyboard',await page.locator('.mobile-menu').isVisible())
 for(let i=0;i<18;i++)await page.keyboard.press('Tab')
 check('Native mobile dialog contains keyboard focus',await page.evaluate(()=>Boolean(document.activeElement?.closest('.mobile-menu'))))
 await page.keyboard.press('Escape');check('Escape restores focus to menu trigger',await page.getByRole('button',{name:'Open navigation'}).evaluate(el=>el===document.activeElement))
 await page.goto('http://127.0.0.1:4174/products',{waitUntil:'networkidle'});const trigger=page.getByRole('button',{name:'Quick preview Kakashi Hatake'});await trigger.focus();await page.keyboard.press('Enter');await page.locator('.product-preview').waitFor({state:'visible'});check('Quick preview opens with keyboard',await page.locator('.product-preview').isVisible());await page.keyboard.press('Escape');check('Product preview restores focus',await trigger.evaluate(el=>el===document.activeElement))
 await writeFile('qa-output/keyboard-results.json',JSON.stringify({passed:checks.length,failed:0,checks},null,2));console.log(`${checks.length} keyboard checks passed`)
}finally{await browser.close()}
