import { chromium } from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle'});await page.waitForFunction(()=>window.armyAPI?.ready,{timeout:120000});
const results=[];
for(let i=0;i<50;i++){const result=await page.evaluate(async i=>{await window.armyAPI.select(i);return window.armyAPI.verify()},i);results.push(result);console.log(JSON.stringify(result));if(!result.passed)throw Error('Render failed '+(i+1));}
await page.evaluate(()=>window.armyAPI.select(18));
const dp=page.waitForEvent('download');await page.click('#save');const download=await dp;await download.saveAs('docs/save-png-test.png');const png=fs.readFileSync('docs/save-png-test.png');if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('PNG signature invalid');
const decoded=await page.evaluate(async()=>{const image=new Image();image.src=document.querySelector('canvas').toDataURL();await image.decode();return {width:image.naturalWidth,height:image.naturalHeight}});if(decoded.width<100||decoded.height<100)throw Error('PNG decode failed');
await page.click('#next');await page.waitForFunction(()=>window.armyAPI.ready);if(!await page.locator('#count').innerText().then(t=>t.startsWith('20')))throw Error('Next failed');await page.click('#prev');await page.waitForFunction(()=>window.armyAPI.ready);if(!await page.locator('#count').innerText().then(t=>t.startsWith('19')))throw Error('Prev failed');
await page.click('#rotate');await page.waitForTimeout(400);await page.click('#zin');await page.click('#zout');await page.click('#reset');await page.click('#rotate');await page.screenshot({path:'docs/gallery-desktop.png',fullPage:true});
await page.setViewportSize({width:390,height:844});await page.waitForTimeout(300);if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('Mobile overflow');await page.screenshot({path:'docs/gallery-phone.png',fullPage:true});
if(errors.length)throw Error(errors.join('\n'));
const report={checkedAt:new Date().toISOString(),passed:results.filter(r=>r.passed).length,total:50,savePNG:{passed:true,file:'save-png-test.png',bytes:png.length,...decoded},navigation:true,mobileOverflow:false,pageErrors:errors,results};fs.writeFileSync('docs/verification.json',JSON.stringify(report,null,2));await browser.close();
