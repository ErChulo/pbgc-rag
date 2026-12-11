'use strict';
// Guided recovery: B3 (written answers after skipping Qwen), P1-10 (Help during
// the guide) and P1-8 (report preview and results survive a save that changes
// nothing they show, and clear when the data changes).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const fsSync=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium:chromiumApi}=(()=>{try{return require('playwright');}catch{return{};}})();
const chromium=chromiumApi||null;
const {showAllTools}=require('./helpers/ui.js');
const ROOT=path.resolve(__dirname,'..');
const target=process.env.PBGC_TEST_URL||pathToFileURL(path.join(ROOT,'index.html')).href;
const profile=target.startsWith('file:')?'actual offline file://':'supplementary HTTP only';
const chromiumPath=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
// Playwright is a dev-only test dependency and is not installed in the copy:
// skip these browser checks instead of failing the default suite without it.
const skipNoChromium=!chromium||!fsSync.existsSync(chromiumPath);
async function session(){
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:900}});
 if(target.startsWith('file:'))await context.setOffline(true);
 const page=await context.newPage(),external=[],errors=[];
 context.on('request',request=>{if(/^https?:|^wss?:/.test(request.url())&&(!process.env.PBGC_TEST_URL||!request.url().startsWith(process.env.PBGC_TEST_URL)))external.push(request.url());});
 await context.route(/^https?:\/\//,route=>process.env.PBGC_TEST_URL&&route.request().url().startsWith(process.env.PBGC_TEST_URL)?route.continue():route.abort());
 page.on('pageerror',error=>errors.push(error.message));
 return {browser,context,page,external,errors};
}
const idle=page=>page.waitForFunction(()=>!document.querySelector('#create-case').disabled);
async function guide(page,step){await page.waitForFunction(step=>document.querySelector('#guide')?.dataset.step===step,step);assert.equal(await page.locator('#guide').getAttribute('data-step'),step);}
const text=(page,id)=>page.evaluate(id=>document.getElementById(id).textContent,id);
async function reachAsk(page){
 await page.goto(target);await idle(page);await guide(page,'welcome');
 await page.locator('#guide-start').click();await guide(page,'qwen');
 await page.locator('#qwen-skip').click();await idle(page);await guide(page,'documents');
 await page.locator('#files').setInputFiles({name:'guided-synthetic-plan.txt',mimeType:'text/plain',buffer:Buffer.from('Normal retirement age is 65.\nSynthetic test information only.')});await idle(page);
 await page.locator('#continue-ask').click();await guide(page,'ask');
}
async function openReportTools(page){
 await page.evaluate(()=>{document.getElementById('advanced-exports').open=true;document.getElementById('report-tools').open=true;});
}

test(`${profile} skipped Qwen still offers written answers in guided Ask`,{timeout:180000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await reachAsk(page);
  assert.equal(await page.locator('#rag-answer-mode').inputValue(),'extractive','Skipping Qwen chooses source passages honestly');
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),true,'The guide offers Qwen after a skip');
  assert.equal(await page.locator('#guide-restart-qwen').innerText(),'Start Qwen for written answers');
  assert.equal(await page.locator('#ask-question').isEnabled(),true,'Source passages still work without Qwen');
  await page.locator('#guide-restart-qwen').click();await guide(page,'qwen');
  assert.equal(await page.locator('#start-qwen').isVisible(),true,'The button leads to the Qwen step');
  await page.locator('#qwen-skip').click();await idle(page);await guide(page,'documents');
  await page.locator('#continue-ask').click();await guide(page,'ask');
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),true,'Skipping again still offers Qwen');
  await page.locator('#guide-read-passages').click();
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),false,'Choosing passages dismisses the offer');
  await page.locator('#guide-back').click();await guide(page,'documents');
  await page.locator('#continue-ask').click();await guide(page,'ask');
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),false,'The dismissal holds when returning to Ask');
  assert.equal(await page.locator('#rag-answer-mode').inputValue(),'extractive');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} recovery button takes focus when Qwen stops during a busy operation`,{timeout:120000,skip:skipNoChromium},async()=>{
 // Office-package cancel path without model weights: Qwen was ready, then stops
 // while an operation is busy. rag-ui announces idle from inside the operation
 // (modelStatus in run()'s finally), so the recovery box first appears on a busy
 // paint; focus must still land on it once the operation ends. This is the
 // transition tests/office-package.test.js asserts after cancelling a real
 // generated answer.
 const {browser,context,page,external,errors}=await session();
 try{
  await reachAsk(page);
  await page.locator('#guide-read-passages').click();
  await page.evaluate(()=>{
   document.getElementById('rag-answer-mode').value='generated';
   dispatchEvent(new CustomEvent('pbgc-model-state',{detail:{state:'ready',message:'Qwen is ready.'}}));
  });
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),false,'Ready Qwen needs no recovery');
  await page.locator('#rag-question').fill('What is the normal retirement age?');
  await page.locator('#ask-question').click();
  await idle(page);
  await page.waitForFunction(()=>document.activeElement.id==='guide-restart-qwen',null,{timeout:10000});
  assert.equal(await page.locator('#guide-qwen-recovery').isVisible(),true,'A stopped assistant offers direct recovery');
  assert.equal(await page.locator('#ask-question').isDisabled(),true,'The guide does not retry a stopped assistant');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} Help stays visible while the guide runs`,{timeout:120000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await guide(page,'welcome');
  await page.waitForFunction(()=>{const link=document.querySelector('nav a[href="#help"]');if(!link)return false;const r=link.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(link).display!=='none';});
  assert.equal(await page.getByRole('link',{name:'Help',exact:true}).isVisible(),true,'Help is reachable during the guide');
  await page.waitForFunction(()=>{const link=document.querySelector('nav a[href="#workspace"]');return link&&getComputedStyle(link).display==='none';});
  assert.equal(await page.getByRole('link',{name:'Workspace',exact:true}).isVisible(),false,'The guide still hides the other nav links');
  assert.equal(await page.getByRole('link',{name:'Notes and tables',exact:true}).isVisible(),false);
  await page.getByRole('link',{name:'Help',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('#help').hidden);
  assert.equal(await page.locator('#help').isVisible(),true);
  assert.match(await page.locator('#help').innerText(),/Write an answer with sources/);
  await page.locator('#help a[href="#workspace"]').click();
  await page.waitForFunction(()=>!document.querySelector('#workspace').hidden);
  assert.equal(await page.locator('#workspace').isVisible(),true,'Help returns to the workspace');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} report preview and results survive a save that changes nothing they show`,{timeout:180000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await guide(page,'welcome');
  await page.locator('#guide-sample').click();await guide(page,'qwen');
  await page.locator('#qwen-skip').click();await idle(page);await guide(page,'documents');
  await showAllTools(page);
  await page.locator('#flow-save').click();await openReportTools(page);
  const pendingReport=page.waitForEvent('download');await page.locator('#export-report').click();await pendingReport;await idle(page);
  assert.match(await text(page,'report-preview'),/Source-linked case review/,'The preview is built');
  await page.locator('#flow-search').click();
  await page.locator('#query').fill('retirement');await page.locator('#search').click();await idle(page);
  assert.match(await text(page,'results'),/1 result/,'Search results are built');
  await page.locator('#flow-save').click();await page.locator('#build-review').click();await idle(page);
  assert.match(await text(page,'review-results'),/Provisional review/,'Review results are built');
  await page.locator('#flow-search').click();
  await page.evaluate(()=>{document.getElementById('graph-tools').open=true;});
  await page.locator('#graph-search').click();await idle(page);
  assert.match(await text(page,'graph-results'),/nodes/,'Graph results are built');
  // A save that changes nothing the regions show: export the layout, import it back.
  await page.locator('#flow-save').click();await openReportTools(page);
  const pendingLayout=page.waitForEvent('download');await page.locator('#export-layout').click();const layoutDownload=await pendingLayout;await idle(page);
  const layout=JSON.parse(await fs.readFile(await layoutDownload.path(),'utf8'));
  await page.locator('#import-layout').setInputFiles({name:'report-layout-v1.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(layout))});await idle(page);
  assert.match(await text(page,'report-preview'),/Source-linked case review/,'The preview survives the save');
  assert.match(await text(page,'results'),/1 result/,'Search results survive the save');
  assert.match(await text(page,'review-results'),/Provisional review/,'Review results survive the save');
  assert.match(await text(page,'graph-results'),/nodes/,'Graph results survive the save');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} report preview and results clear when the documents change`,{timeout:180000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await guide(page,'welcome');
  await page.locator('#guide-sample').click();await guide(page,'qwen');
  await page.locator('#qwen-skip').click();await idle(page);await guide(page,'documents');
  await showAllTools(page);
  await page.locator('#flow-save').click();await openReportTools(page);
  const pendingReport=page.waitForEvent('download');await page.locator('#export-report').click();await pendingReport;await idle(page);
  await page.locator('#flow-search').click();
  await page.locator('#query').fill('retirement');await page.locator('#search').click();await idle(page);
  assert.match(await text(page,'report-preview'),/Source-linked case review/);
  assert.match(await text(page,'results'),/1 result/);
  await page.locator('#flow-documents').click();
  await page.locator('#files').setInputFiles({name:'second-plan.txt',mimeType:'text/plain',buffer:Buffer.from('Second synthetic document. Normal retirement age is 65.')});await idle(page);
  assert.equal((await text(page,'report-preview')).trim(),'','New documents clear the stale preview');
  assert.equal((await text(page,'results')).trim(),'','New documents clear the stale search results');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} report preview survives switching workspaces away and back`,{timeout:180000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await guide(page,'welcome');
  await page.locator('#guide-sample').click();await guide(page,'qwen');
  await page.locator('#qwen-skip').click();await idle(page);await guide(page,'documents');
  await showAllTools(page);
  const caseId=await page.locator('#workspace-select').inputValue();
  await page.locator('#flow-save').click();await openReportTools(page);
  const pendingReport=page.waitForEvent('download');await page.locator('#export-report').click();await pendingReport;await idle(page);
  assert.match(await text(page,'report-preview'),/Source-linked case review/);
  await page.locator('#flow-case').click();
  await page.locator('#case-name').fill('Second empty case');await page.locator('#create-case').click();await idle(page);
  assert.equal((await text(page,'report-preview')).trim(),'','The other case has no preview of its own');
  await page.locator('#workspace-select').selectOption(caseId);await idle(page);
  assert.match(await text(page,'report-preview'),/Source-linked case review/,'Returning restores the preview');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});
