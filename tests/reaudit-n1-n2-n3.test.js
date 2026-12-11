'use strict';
// Re-audit 2026-12-11 blockers N1, N2, N3:
// N1: a partial OCR import of a PDF over 200 pages (profile selectedRange
//     1-200) must survive export verification, package restore, all-workspace
//     backup/restore, and recovery reload.
// N2: the report preview must show the active case's own preview after
//     switching between two cases that both built one.
// N3: reading scanned pages rebuilds a source with the same id and file hash
//     but more records; kept search/review/graph/preview results from before
//     the rebuild must clear.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const fsSync=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium:chromiumApi}=(()=>{try{return require('playwright');}catch{return{};}})();
const chromium=chromiumApi||null;
const {showAllTools}=require('./helpers/ui.js');
const {buildPdf}=require('./helpers/scale-fixture.js');
const {syntheticImagePdf}=require('./helpers/ocr-fixture.js');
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
 page.on('dialog',dialog=>dialog.accept());
 return {browser,context,page,external,errors};
}
const idle=page=>page.waitForFunction(()=>!document.querySelector('#create-case').disabled,null,{timeout:180000});
const text=(page,id)=>page.evaluate(id=>document.getElementById(id).textContent,id);
async function clickDownload(page,selector){
 await page.evaluate(selector=>{let node=document.querySelector(selector);while(node){if(node.tagName==='DETAILS')node.open=true;node=node.parentElement;}},selector);
 const pending=page.waitForEvent('download',{timeout:120000}).then(download=>({download}),error=>({error}));
 await page.locator(selector).click();await idle(page);
 const result=await Promise.race([pending,page.waitForTimeout(1000).then(()=>({}))]);
 assert.ok(result.download,`expected a download from ${selector}; status was: ${await text(page,'status')}`);
 return result.download;
}
async function openReportTools(page){
 await page.evaluate(()=>{document.getElementById('advanced-exports').open=true;document.getElementById('report-tools').open=true;});
}

test(`${profile} N1 partial OCR import of a 250-page PDF survives export, restore, backup and recovery reload`,{timeout:300000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await showAllTools(page);
  await page.locator('#case-name').fill('Synthetic long OCR case');await page.locator('#create-case').click();await idle(page);
  await page.locator('#pdf-ocr').check();
  await page.locator('#files').setInputFiles({name:'synthetic-long-plan.pdf',mimeType:'application/pdf',buffer:buildPdf(250)});await idle(page);
  assert.match(await text(page,'sources'),/synthetic-long-plan\.pdf · 200 passages/,'first 200 pages imported');
  // Export verification re-parses the stored profile (validatePackage).
  const exported=JSON.parse(await fs.readFile(await (await clickDownload(page,'#export-case')).path(),'utf8'));
  assert.deepEqual(exported.sources[0].processing.selectedRange,{start:1,end:200},'partial OCR profile is stored');
  assert.equal(exported.sources[0].records.length,200);
  // Package restore re-parses the same profile.
  await page.locator('#import-case').setInputFiles({name:'synthetic-long-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});await idle(page);
  assert.match(await text(page,'restore-feedback'),/Case restored/,'package restore succeeds');
  // All-workspace backup and its restore re-parse every case (validateCatalog).
  const backup=JSON.parse(await fs.readFile(await (await clickDownload(page,'#export-catalog')).path(),'utf8'));
  assert.ok(backup.cases.length>=2,'backup holds both copies of the long-PDF case');
  await page.locator('#import-catalog').setInputFiles({name:'synthetic-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});await idle(page);
  assert.match(await text(page,'status'),/All-workspace backup restored/,'backup restore succeeds');
  // Recovery reload re-parses the saved catalog on startup.
  await page.reload();await idle(page);
  assert.match(await text(page,'status'),/Local recovery copy restored and verified/,'recovery reload succeeds');
  assert.match(await text(page,'sources'),/synthetic-long-plan\.pdf · 200 passages/,'long PDF is present after reload');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} N2 report preview shows the active case after switching between two cases with previews`,{timeout:300000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await showAllTools(page);
  await page.locator('#case-name').fill('Case Alpha');await page.locator('#create-case').click();await idle(page);
  const alphaId=await page.locator('#workspace-select').inputValue();
  await page.locator('#files').setInputFiles({name:'alpha-plan.txt',mimeType:'text/plain',buffer:Buffer.from('Alpha synthetic plan. Normal retirement age is 65.')});await idle(page);
  await openReportTools(page);
  await clickDownload(page,'#export-report');
  assert.match(await text(page,'report-preview'),/alpha-plan\.txt/,'Alpha preview built');
  await page.locator('#case-name').fill('Case Beta');await page.locator('#create-case').click();await idle(page);
  const betaId=await page.locator('#workspace-select').inputValue();
  assert.notEqual(betaId,alphaId);
  await page.locator('#files').setInputFiles({name:'beta-plan.txt',mimeType:'text/plain',buffer:Buffer.from('Beta synthetic plan. Normal retirement age is 62.')});await idle(page);
  await openReportTools(page);
  await clickDownload(page,'#export-report');
  assert.match(await text(page,'report-preview'),/beta-plan\.txt/,'Beta preview built');
  await page.locator('#workspace-select').selectOption(alphaId);await idle(page);
  assert.match(await text(page,'active-case'),/Case Alpha/);
  assert.match(await text(page,'report-preview'),/alpha-plan\.txt/,'returning to Alpha shows Alpha preview');
  assert.doesNotMatch(await text(page,'report-preview'),/beta-plan\.txt/,'Beta document must not show while Alpha is active');
  await page.locator('#workspace-select').selectOption(betaId);await idle(page);
  assert.match(await text(page,'active-case'),/Case Beta/);
  assert.match(await text(page,'report-preview'),/beta-plan\.txt/,'returning to Beta shows Beta preview');
  assert.doesNotMatch(await text(page,'report-preview'),/alpha-plan\.txt/,'Alpha document must not show while Beta is active');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});

test(`${profile} N3 reading scanned pages clears kept results built before the OCR rebuild`,{timeout:300000,skip:skipNoChromium},async()=>{
 const {browser,context,page,external,errors}=await session();
 try{
  await page.goto(target);await idle(page);await showAllTools(page);
  const original=await syntheticImagePdf(page,{nativeFirst:true});
  await page.locator('#case-name').fill('Synthetic stale results case');await page.locator('#create-case').click();await idle(page);
  await page.locator('#pdf-ocr').uncheck();
  await page.locator('#files').setInputFiles({name:'synthetic-mixed.pdf',mimeType:'application/pdf',buffer:original});await idle(page);
  assert.match(await text(page,'sources'),/1 scanned page is still unread/);
  await page.locator('#query').fill('Synthetic native');await page.locator('#search').click();await idle(page);
  assert.match(await text(page,'results'),/1 result/,'search results built before OCR');
  await page.locator('#build-review').click();await idle(page);
  assert.match(await text(page,'review-results'),/Provisional review/,'review built before OCR');
  await page.evaluate(()=>{document.getElementById('graph-tools').open=true;});
  await page.locator('#graph-search').click();await idle(page);
  assert.match(await text(page,'graph-results'),/nodes/,'graph results built before OCR');
  await openReportTools(page);
  await clickDownload(page,'#export-report');
  assert.match(await text(page,'report-preview'),/synthetic-mixed\.pdf/,'report preview built before OCR');
  // Same source id and file hash, more records after OCR.
  await page.locator('#sources').getByRole('button',{name:'Read scanned pages',exact:true}).click();await idle(page);
  assert.match(await text(page,'status'),/Scanned pages read/);
  assert.match(await text(page,'sources'),/machine-read text/i,'OCR records were added');
  assert.equal((await text(page,'results')).trim(),'','stale search results clear after OCR rebuild');
  assert.equal((await text(page,'review-results')).trim(),'','stale review clears after OCR rebuild');
  assert.equal((await text(page,'graph-results')).trim(),'','stale graph results clear after OCR rebuild');
  assert.equal((await text(page,'report-preview')).trim(),'','stale report preview clears after OCR rebuild');
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await context.close();await browser.close();}
});
