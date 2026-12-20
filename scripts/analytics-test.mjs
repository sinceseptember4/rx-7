import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME})
try {
 const page=await browser.newPage()
 const origin='https://sinceseptember4.net'
 const requests=[]
 await page.route('**/*',r=>{
   const u=new URL(r.request().url())
   if(u.origin!==origin){requests.push(u.href);return r.fulfill({body:'',contentType:'application/javascript'})}
   const file='dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'')
   return fs.existsSync(file)?r.fulfill({path:file}):r.abort()
 })
 await page.goto(origin)
 await page.click('#analytics-no')
 await page.reload()
 assert.equal(requests.length,0)
 await page.click('#analytics-settings')
 await page.click('#analytics-yes')
 await page.waitForFunction(()=>window.dataLayer?.length===2)
 await page.goto(origin+'/tools/json/')
 await page.goto(origin+'/blog/search/')
 assert.deepEqual(requests,['https://www.googletagmanager.com/gtag/js?id=G-G5E4HCEQ64'])
 await page.goto(origin+'/privacy/')
 await page.click('#analytics-settings')
 await page.click('#analytics-no')
 await page.waitForFunction(()=>!window.dataLayer)
 assert.equal(requests.length,2)
 console.log('Consent, refusal, exclusion, revocation OK')
} finally {await browser.close()}
