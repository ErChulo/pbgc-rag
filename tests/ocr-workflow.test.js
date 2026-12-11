'use strict';
const {showAllTools}=require('./helpers/ui.js');
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const path=require('node:path');const {pathToFileURL}=require('node:url');const {createHash}=require('node:crypto');const {chromium}=require('playwright');const {syntheticImagePdf}=require('./helpers/ocr-fixture.js');
const root=path.resolve(__dirname,'..'),target=process.env.PBGC_TEST_URL||pathToFileURL(path.join(root,'index.html')).href;
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
test(`${target.startsWith('file:')?'actual file://':'supplementary HTTP only'} OCR import, original bytes, v3 export/rebuild and unsupported-engine rejection`,{timeout:240000},async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext();if(target.startsWith('file:'))await context.setOffline(true);const page=await context.newPage(),external=[];
 context.on('request',request=>{if(/^https?:|^wss?:/.test(request.url())&&!request.url().startsWith(process.env.PBGC_TEST_URL||'file:'))external.push(request.url());});
 await context.route(/^https?:\/\//,route=>process.env.PBGC_TEST_URL&&route.request().url().startsWith(process.env.PBGC_TEST_URL)?route.continue():route.abort());
 await page.goto(target);await showAllTools(page);await page.waitForFunction(()=>!document.querySelector('#create-case').disabled);
 const original=await syntheticImagePdf(page);await page.locator('#case-name').fill('Synthetic scanned case');await page.locator('#create-case').click();await page.waitForFunction(()=>!document.querySelector('#files').disabled);
 await page.locator('#files').setInputFiles({name:'synthetic-scanned.pdf',mimeType:'application/pdf',buffer:original});await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});
 assert.match(await page.locator('#sources').innerText(),/No readable text/);await page.locator('#sources').getByRole('button',{name:'Read scanned pages',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});assert.match(await page.locator('#sources').innerText(),/machine-read text/i);await page.locator('#query').fill('retirement');await page.locator('#search').click();await page.waitForFunction(()=>!document.querySelector('#search').disabled);
 assert.match(await page.locator('#results').innerText(),/65/);assert.match(await page.locator('#results').innerText(),/Machine-read line/);
 await page.locator('#results').getByRole('button',{name:'View evidence',exact:true}).first().click();assert.match(await page.locator('#source-meta').innerText(),/OCR/);await page.getByRole('button',{name:'Close evidence',exact:true}).click();
 const [sourceDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#sources').getByRole('button',{name:'Save original',exact:true}).click()]);assert.equal(hash(await fs.readFile(await sourceDownload.path())),hash(original));
 const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#export-case').click()]);await page.waitForFunction(()=>!document.querySelector('#export-case').disabled,null,{timeout:180000});const exported=JSON.parse(await fs.readFile(await download.path(),'utf8'));
 assert.equal(exported.schemaVersion,3);assert.equal(download.suggestedFilename(),'pbgc-rag-case-v3.json');assert.equal(exported.sources[0].hash,hash(original));assert.equal(exported.sources[0].processing.schemaVersion,3);assert.equal(exported.sources[0].processing.pdfOcr,'bounded-missing-text');assert.equal(exported.sources[0].processing.maxPages,20);assert.ok(exported.sources[0].records.some(record=>record.locator.type==='pdf-ocr-line'&&/65/.test(record.text)));
 const forged=structuredClone(exported);forged.sources[0].records=[{text:'The retirement age is 999.',locator:{type:'pdf-ocr-line',page:99}}];
 await page.locator('#import-case').setInputFiles({name:'synthetic-ocr-restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(forged))});await page.waitForFunction(()=>!document.querySelector('#import-case').disabled,null,{timeout:180000});assert.match(await page.locator('#restore-feedback').innerText(),/Case restored/);
 const [restoredDownload]=await Promise.all([page.waitForEvent('download'),page.locator('#export-case').click()]);await page.waitForFunction(()=>!document.querySelector('#export-case').disabled,null,{timeout:180000});const restored=JSON.parse(await fs.readFile(await restoredDownload.path(),'utf8'));assert.deepEqual(restored.sources[0].records,exported.sources[0].records);assert.equal(restored.sources[0].hash,exported.sources[0].hash);
 const previous=await page.locator('#active-case').innerText();const changed=structuredClone(exported);changed.sources[0].processing.engineId='unsupported-engine';await page.locator('#import-case').setInputFiles({name:'synthetic-unsupported-ocr.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(changed))});await page.waitForFunction(()=>!document.querySelector('#import-case').disabled);assert.match(await page.locator('#restore-feedback').innerText(),/Unsupported or changed OCR/);assert.equal(await page.locator('#active-case').innerText(),previous);
 const wrongSchema=structuredClone(exported);wrongSchema.schemaVersion=1;await page.locator('#import-case').setInputFiles({name:'synthetic-wrong-schema.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wrongSchema))});await page.waitForFunction(()=>!document.querySelector('#import-case').disabled);assert.match(await page.locator('#restore-feedback').innerText(),/version 3/);assert.equal(await page.locator('#active-case').innerText(),previous);assert.deepEqual(external,[]);
 }finally{await browser.close();}
});
test(`${target.startsWith('file:')?'actual file://':'supplementary HTTP only'} mixed PDF import offers one click that reads all scanned pages`,{timeout:240000},async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext();if(target.startsWith('file:'))await context.setOffline(true);const page=await context.newPage(),external=[];
 context.on('request',request=>{if(/^https?:|^wss?:/.test(request.url())&&!request.url().startsWith(process.env.PBGC_TEST_URL||'file:'))external.push(request.url());});
 await context.route(/^https?:\/\//,route=>process.env.PBGC_TEST_URL&&route.request().url().startsWith(process.env.PBGC_TEST_URL)?route.continue():route.abort());
 await page.goto(target);await showAllTools(page);await page.waitForFunction(()=>!document.querySelector('#create-case').disabled);
 assert.equal(await page.locator('#pdf-ocr').isChecked(),false,'default import does not OCR');
 const original=await syntheticImagePdf(page,{nativeFirst:true});
 await page.locator('#case-name').fill('Synthetic mixed case');await page.locator('#create-case').click();await page.waitForFunction(()=>!document.querySelector('#files').disabled);
 await page.locator('#files').setInputFiles({name:'synthetic-mixed.pdf',mimeType:'application/pdf',buffer:original});await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});
 assert.match(await page.locator('#sources').innerText(),/1 scanned page is still unread/);
 await page.locator('#sources').getByRole('button',{name:'Read scanned pages',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});
 assert.match(await page.locator('#status').innerText(),/Scanned pages read/);
 assert.match(await page.locator('#sources').innerText(),/machine-read text/i);
 assert.doesNotMatch(await page.locator('#sources').innerText(),/still unread/);
 await page.locator('#query').fill('retirement');await page.locator('#search').click();await page.waitForFunction(()=>!document.querySelector('#search').disabled);
 assert.match(await page.locator('#results').innerText(),/65/);
 await page.locator('#query').fill('Synthetic native text');await page.locator('#search').click();await page.waitForFunction(()=>!document.querySelector('#search').disabled);
 assert.match(await page.locator('#results').innerText(),/Synthetic native text page/);
 assert.deepEqual(external,[]);
 }finally{await browser.close();}
});
test(`${target.startsWith('file:')?'actual file://':'supplementary HTTP only'} one click past twenty scanned pages names the pages still unread`,{timeout:300000},async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{const context=await browser.newContext();if(target.startsWith('file:'))await context.setOffline(true);const page=await context.newPage(),external=[];
 context.on('request',request=>{if(/^https?:|^wss?:/.test(request.url())&&!request.url().startsWith(process.env.PBGC_TEST_URL||'file:'))external.push(request.url());});
 await context.route(/^https?:\/\//,route=>process.env.PBGC_TEST_URL&&route.request().url().startsWith(process.env.PBGC_TEST_URL)?route.continue():route.abort());
 await page.goto(target);await showAllTools(page);await page.waitForFunction(()=>!document.querySelector('#create-case').disabled);
 const original=await syntheticImagePdf(page,{nativeFirst:true,imagePages:25});
 await page.locator('#case-name').fill('Synthetic many scanned pages');await page.locator('#create-case').click();await page.waitForFunction(()=>!document.querySelector('#files').disabled);
 await page.locator('#files').setInputFiles({name:'synthetic-many-scanned.pdf',mimeType:'application/pdf',buffer:original});await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});
 assert.match(await page.locator('#sources').innerText(),/25 scanned pages are still unread/);
 await page.locator('#sources').getByRole('button',{name:'Read scanned pages',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('#files').disabled,null,{timeout:180000});
 assert.match(await page.locator('#status').innerText(),/5 more scanned pages are still unread/);
 assert.match(await page.locator('#status').innerText(),/at most 20 scanned pages/);
 assert.match(await page.locator('#sources').innerText(),/at most 20 scanned pages per document/);
 assert.equal(await page.locator('#sources').getByRole('button',{name:'Read scanned pages',exact:true}).count(),0,'no repeat click can re-read the same pages');
 assert.deepEqual(external,[]);
 }finally{await browser.close();}
});
