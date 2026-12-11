'use strict';
// MOCK protocol: native PDF parsing and bounded PDF OCR are stubbed with
// shape-correct results. These checks prove the large-case path calls OCR
// and reports coverage; real rendering and recognition are proven by the
// browser OCR tests.
const {test}=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const rag=require('../assets/rag.js'),chunking=require('../assets/chunking.js'),terms=require('../assets/case-term-index.js');
const api=globalThis.PBGCRag={...rag,...chunking,...terms};
const {createCaseCollection,COLLECTION_LIMITS}=require('../assets/case-collection.js');
const PROFILE='large-case-corpus-v1',AUTH='authenticated-local-derived-v1';
const pdfBytes=new TextEncoder().encode('%PDF-1.4\nsynthetic large-case protocol fixture');
function nativeRecord(text,page){return{text,locator:{type:'pdf-text-item',page,item:1,transform:[1,0,0,1,10,20],width:40,height:10,pageView:[0,0,612,792],pageRotation:0,coordinateSystem:'PDF user space',advanceBox:[10,10,50,20],regionPrecision:'approximate text advance box; not glyph bounds'},textLayer:{origin:'native-or-external-OCR-unknown',verification:'unverified-source-text-layer'}};}
function ocrRecord(text,page){return{text,locator:{type:'pdf-ocr-line',page,line:1,bbox:{x:10,y:10,width:40,height:10},imageWidth:100,imageHeight:100,pageView:[0,0,100,100],pageRotation:0,renderTransform:[1,0,0,1,0,0],coordinateSystem:'rendered page pixels',regionPrecision:'machine-estimated OCR line region; not native PDF text or glyph bounds'},ocr:{engineId:'synthetic-engine',confidence:95,verification:'unverified-machine-text'}};}
function fakeVault(){
 const sources=new Map(),shards=new Map();let revision=1;
 return{
  getCase:async()=>({id:'mock-case',revision}),
  listSources:async()=>[...sources.values()].map(source=>({id:source.id,name:source.name,hash:source.hash,revision:source.revision})),
  getSource:async(caseId,sourceId)=>sources.get(sourceId)||null,
  putSource:async(caseId,source)=>{const stored={...source,revision:1};sources.set(source.id,stored);return stored;},
  deleteSource:async(caseId,sourceId)=>{sources.delete(sourceId);},
  getShard:async(caseId,sourceId,kind,id)=>shards.get(sourceId+':'+kind+':'+id)||null,
  putShard:async(caseId,sourceId,shard)=>{shards.set(sourceId+':'+shard.kind+':'+shard.id,{sourceId,sourceHash:sources.get(sourceId)?.hash,verification:AUTH,payload:shard.payload,bytes:100});return{caseRevision:revision};},
  async *iterateShards(caseId,{kind,sourceId}={}){for(const [key,shard] of shards){const [sid,k,id]=key.split(':');if((!sourceId||sid===sourceId)&&k===kind)yield{...shard,id};}},
  _sources:sources,_shards:shards
 };
}
function harness({totalPages,nativePages,ocrText='Normal retirement age is 65.',failOcr=null}={}){
 const calls={native:[],nativeResults:[],ocr:[]};
 api.validatePdfExtraction=result=>result;
 api.parsePdfBytes=async(bytes,options)=>{
  calls.native.push(options);
  const start=options.pages.start,end=Math.min(options.pages.end,totalPages);
  const records=nativePages.filter(page=>page>=start&&page<=end).map(page=>nativeRecord('Synthetic native header '+page+'.',page));
  const pageCoverage=Array.from({length:totalPages},(_,index)=>{const page=index+1,inWindow=page>=start&&page<=end,native=nativePages.includes(page);
   return{page,nativeText:!inWindow?'skipped':native?'extracted':'none',nativeRecords:inWindow&&native?1:0,nativeCharacters:inWindow&&native?25:0,nativeTextOrigin:'native-or-external-OCR-unknown',...(!inWindow?{reason:'outside-selected-range'}:{})};});
  const skipped=pageCoverage.filter(row=>row.nativeText==='skipped').map(row=>({page:row.page,reason:row.reason}));
  const result={format:'pdf',parserVersion:`pdfjs-6.4.299-adapter-2:pages-${start}-${end}`,records,warnings:['PDF text extraction only. Synthetic fixture.'],pageCoverage,extractionCoverage:{schemaVersion:1,kind:'native-text',totalPages,complete:skipped.length===0,skippedPages:skipped,selectedRange:{start,end}}};
  calls.nativeResults.push(result);return result;
 };
 api.parsePdfWithOcr=async(bytes,options)=>{
  calls.ocr.push(options);
  if(failOcr)throw failOcr;
  const native=options.nativeExtraction,range=native.extractionCoverage.selectedRange;
  const missing=Array.from({length:range.end-range.start+1},(_,index)=>index+range.start).filter(page=>!nativePages.includes(page));
  const attempted=missing.slice(0,options.maxPages??20),skipped=missing.slice(options.maxPages??20);
  const records=native.records.slice();
  for(const page of attempted)records.push(ocrRecord(ocrText,page));
  records.sort((a,b)=>a.locator.page-b.locator.page);
  const pageCoverage=Array.from({length:totalPages},(_,index)=>{const page=index+1,native=nativePages.includes(page),ocr=attempted.includes(page);
   return{page,nativeText:native?'extracted':'none',nativeRecords:native?1:0,nativeCharacters:native?25:0,nativeTextOrigin:'native-or-external-OCR-unknown',ocr:ocr?'processed':'not-processed',ocrRecords:ocr?1:0,coverage:ocr?(native?'native-and-ocr':'ocr-only'):(native?'native-only':'unprocessed'),imageContent:ocr?'ocr-attempted':'not-ocr-processed',textFound:!!(native||ocr)};});
  const nativeOnlyPages=nativePages.filter(page=>!attempted.includes(page));
  const warnings=['PDF text item order is parser order, not a guaranteed reading order.','Machine OCR text and line regions are estimates. Verify every OCR value, especially numbers, dates and negation, against the original page image.'];
  if(attempted.length)warnings.push(`OCR attempted ${attempted.length} pages with no native text. Empty recognition does not prove a blank page.`);
  if(skipped.length)warnings.push(`OCR page budget reached. Pages not OCR-processed: ${skipped.join(', ')}. Their image content is not searchable; read these original pages or choose a separate bounded subset.`);
  if(nativeOnlyPages.length)warnings.push(`Pages with native text but image areas not OCR-processed: ${nativeOnlyPages.join(', ')}. A stamp, header or Adobe OCR text layer does not prove that all image content was extracted. Native text-layer origin is unknown.`);
  return{format:'pdf',parserVersion:'pdf-ocr-bounded-v3:synthetic',records,warnings,sourceProcessing:{schemaVersion:3,pdfOcr:'bounded-missing-text',engineId:'synthetic-engine',maxPages:options.maxPages??20,selectedRange:{...range}},pageCoverage,extractionCoverage:{schemaVersion:1,kind:'native-and-ocr-text',totalPages,complete:!pageCoverage.some(row=>row.coverage==='unprocessed'),skippedPages:skipped.map(page=>({page,reason:'ocr-page-budget'})),nativeOnlyPages,imageContentFullyProcessed:attempted.length===totalPages,ocrPages:attempted,unprocessedPages:pageCoverage.filter(row=>row.coverage==='unprocessed').map(row=>row.page),selectedRange:{...range}}};
 };
 return{calls};
}
async function importPdf(vault,{name='mixed.pdf',totalPages,nativePages,failOcr}={}){
 const {calls}=harness({totalPages,nativePages,failOcr});
 const collection=await createCaseCollection({vault});
 const file=new File([pdfBytes],name,{type:'application/pdf'});
 const imported=await collection.importFiles('mock-case',[file]);
 return{collection,vault,calls,imported};
}
async function storedRecords(vault,sourceId){
 const records=[];
 for await(const shard of vault.iterateShards('mock-case',{kind:'records',sourceId}))if(Array.isArray(shard.payload.records))records.push(...shard.payload.records);
 return records;
}

test('MOCK wiring: large-case PDF import OCRs image-only pages with main-path coverage flags',async()=>{
 const vault=fakeVault();
 const {collection,calls,imported}=await importPdf(vault,{totalPages:2,nativePages:[1]});
 assert.equal(imported[0].status,'imported',JSON.stringify(imported));
 assert.equal(calls.native.length,1);assert.equal(calls.ocr.length,1);
 const ocrCall=calls.ocr[0];
 assert.equal(ocrCall.mode,'bounded-missing-text');assert.equal(ocrCall.maxPages,20);
 assert.equal(ocrCall.maxInputBytes,COLLECTION_LIMITS.sourceBytes);assert.equal(ocrCall.maxDocumentPages,10000);
 assert.equal(ocrCall.nativeExtraction,calls.nativeResults[0],'the native window result is handed to OCR, not re-parsed');
 assert.equal(ocrCall.nativeExtraction.parserVersion,'pdfjs-6.4.299-adapter-2:pages-1-2');
 assert.deepEqual(ocrCall.nativeExtraction.extractionCoverage.selectedRange,{start:1,end:2});
 const summary=await collection.summary('mock-case',imported[0].source.id);
 assert.deepEqual(summary.pageCoverage.map(page=>page.coverage),['native-only','ocr-only']);
 assert.deepEqual(summary.pageCoverage.map(page=>page.imageContent),['not-ocr-processed','ocr-attempted']);
 assert.equal(summary.coverageComplete,true);assert.deepEqual(summary.unreadPages,[]);
 assert.ok(summary.warnings.some(warning=>/image areas not OCR-processed: 1/.test(warning)));
 assert.ok(summary.warnings.some(warning=>/Machine OCR/.test(warning)));
 const records=await storedRecords(vault,imported[0].source.id);
 assert.ok(records.some(record=>record.locator.type==='pdf-ocr-line'&&/Normal retirement age is 65/.test(record.text)));
 assert.ok(records.some(record=>record.locator.type==='pdf-text-item'&&record.locator.page===1));
 const found=await collection.search('mock-case','normal retirement age');
 assert.ok(found.results.some(chunk=>/Normal retirement age is 65/.test(chunk.text)),JSON.stringify(found.results.map(chunk=>chunk.text)));
});

test('MOCK wiring: failed large-case OCR keeps native text and names the unread window',async()=>{
 const vault=fakeVault();
 const failure=Error('Synthetic OCR worker blocked.');
 const {collection,calls,imported}=await importPdf(vault,{totalPages:2,nativePages:[1],failOcr:failure});
 assert.equal(imported[0].status,'imported',JSON.stringify(imported));
 assert.equal(calls.ocr.length,1);
 const summary=await collection.summary('mock-case',imported[0].source.id);
 assert.ok(summary.warnings.some(warning=>/Scanned pages in pages 1–2 could not be read: Synthetic OCR worker blocked/.test(warning)));
 assert.ok(summary.warnings.some(warning=>/Native text was kept/.test(warning)));
 assert.equal(summary.coverageComplete,false);assert.deepEqual(summary.unreadPages,[2]);
 assert.deepEqual(summary.pageCoverage.map(page=>page.nativeText),['extracted','none']);
 const records=await storedRecords(vault,imported[0].source.id);
 assert.equal(records.length,1);assert.equal(records[0].locator.type,'pdf-text-item');
});

test('MOCK wiring: all-native large-case PDF still gets OCR coverage reporting across both windows',async()=>{
 const vault=fakeVault();
 const totalPages=250,nativePages=Array.from({length:totalPages},(_,index)=>index+1);
 const {collection,calls,imported}=await importPdf(vault,{totalPages,nativePages});
 assert.equal(imported[0].status,'imported',JSON.stringify(imported));
 assert.equal(calls.native.length,2);assert.equal(calls.ocr.length,2);
 assert.deepEqual(calls.ocr.map(call=>call.nativeExtraction.extractionCoverage.selectedRange),[{start:1,end:200},{start:201,end:250}]);
 const summary=await collection.summary('mock-case',imported[0].source.id);
 assert.equal(summary.pageCoverage.length,250);
 assert.ok(summary.pageCoverage.every(page=>page.nativeText==='extracted'&&page.coverage==='native-only'));
 assert.equal(summary.coverageComplete,true);assert.deepEqual(summary.unreadPages,[]);
 const found=await collection.search('mock-case','Synthetic native header 250');
 assert.ok(found.results.some(chunk=>chunk.text.includes('Synthetic native header 250')));
});

test('MOCK wiring: cancelled large-case OCR aborts the import and removes the partial source',async()=>{
 const vault=fakeVault();
 const abort=Error('PDF OCR cancelled. No new source was accepted.');abort.name='AbortError';
 const collection=await createCaseCollection({vault});
 harness({totalPages:2,nativePages:[1],failOcr:abort});
 await assert.rejects(collection.importFiles('mock-case',[new File([pdfBytes],'mixed.pdf',{type:'application/pdf'})]),error=>error.name==='AbortError');
 assert.equal(vault._sources.size,0);
});
